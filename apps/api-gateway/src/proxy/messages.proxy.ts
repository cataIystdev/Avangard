/**
 * Модуль проксирования запросов к Messages Service
 *
 * Реализует reverse proxy для маршрутов `/api/v1/messages/*`.
 * Перед проксированием валидирует JWT-токен из заголовка Authorization.
 * При успешной валидации добавляет заголовок `X-User-Id`.
 *
 * @module proxy/messages
 */

import { Elysia } from "elysia";
import { config } from "../config";
import { validateJwt } from "../middleware/jwt.middleware";

/**
 * Elysia-плагин для проксирования запросов к Messages Service.
 *
 * Алгоритм:
 * 1. Извлечение токена из Authorization: Bearer <token>
 * 2. Валидация JWT
 * 3. При невалидном -- 401 Unauthorized
 * 4. При валидном -- X-User-Id + проксирование на messages-service
 */
export const messagesProxy = new Elysia({ prefix: "/api/v1/messages" }).all(
  "/*",
  async ({ request, path }) => {
    /** Шаг 1: Валидация JWT */
    const authHeader = request.headers.get("authorization");
    const jwtResult = await validateJwt(authHeader ?? undefined);

    if (!jwtResult.valid || !jwtResult.userId) {
      return new Response(
        JSON.stringify({
          success: false,
          message: jwtResult.error ?? "Не авторизован",
          code: "UNAUTHORIZED",
        }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    /** Шаг 2: Формирование пути для messages-service */
    const url = new URL(request.url);
    const messagesPath = path.replace("/api/v1/messages", "");
    const targetUrl = `${config.messagesServiceUrl}${messagesPath}${url.search}`;

    /** Шаг 3: Подготовка заголовков */
    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.set("X-User-Id", jwtResult.userId);

    /** Шаг 4: Извлечение тела запроса */
    const hasBody = !["GET", "HEAD"].includes(request.method);
    const body = hasBody ? await request.clone().text() : undefined;

    try {
      /** Шаг 5: Проксирование */
      const response = await fetch(targetUrl, {
        method: request.method,
        headers,
        body,
      });

      const responseBody = await response.text();
      const responseHeaders = new Headers(response.headers);

      return new Response(responseBody, {
        status: response.status,
        headers: responseHeaders,
      });
    } catch (error) {
      console.error(
        `Ошибка проксирования на messages-service (${targetUrl}):`,
        error
      );

      return new Response(
        JSON.stringify({
          success: false,
          message: "Messages Service недоступен",
          code: "SERVICE_UNAVAILABLE",
        }),
        {
          status: 502,
          headers: { "Content-Type": "application/json" },
        }
      );
    }
  }
);
