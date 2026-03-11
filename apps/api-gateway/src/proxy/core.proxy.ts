/**
 * Модуль проксирования запросов к Core Service
 *
 * Реализует reverse proxy для маршрутов `/api/v1/core/*`.
 * Перед проксированием валидирует JWT-токен из заголовка Authorization.
 * При успешной валидации добавляет заголовок `X-User-Id` с идентификатором
 * пользователя из payload токена.
 *
 * Этот proxy является единственным путём доступа к Core Service
 * для внешних клиентов, что обеспечивает центральную точку авторизации.
 *
 * @module proxy/core
 */

import { Elysia } from "elysia";
import { config } from "../config";
import { validateJwt } from "../middleware/jwt.middleware";

/**
 * Создаёт Elysia-плагин для проксирования запросов к Core Service.
 *
 * Алгоритм:
 * 1. Извлечение токена из заголовка Authorization: Bearer <token>
 * 2. Валидация JWT (подпись, срок действия, issuer)
 * 3. При невалидном токене -- возврат 401 Unauthorized
 * 4. При валидном -- добавление X-User-Id и проксирование на core-service
 *
 * @returns Elysia-плагин с маршрутами проксирования
 */
export const coreProxy = new Elysia({ prefix: "/api/v1/core" }).all(
  "/*",
  async ({ request, path }) => {
    /** Шаг 1: Валидация JWT-токена */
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

    /** Шаг 2: Формирование пути для core-service */
    const url = new URL(request.url);
    const corePath = path.replace("/api/v1/core", "");
    const targetUrl = `${config.coreServiceUrl}${corePath}${url.search}`;

    /** Шаг 3: Подготовка заголовков */
    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.set("X-User-Id", jwtResult.userId);

    /** Шаг 4: Извлечение тела запроса */
    const hasBody = !["GET", "HEAD"].includes(request.method);
    const body = hasBody ? await request.clone().text() : undefined;

    try {
      /** Шаг 5: Проксирование запроса */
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
        `Ошибка проксирования на core-service (${targetUrl}):`,
        error
      );

      return new Response(
        JSON.stringify({
          success: false,
          message: "Core Service недоступен",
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
