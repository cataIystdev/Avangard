/**
 * Модуль проксирования запросов к Users API (auth-service)
 *
 * Реализует reverse proxy для маршрутов `/api/v1/users/*`.
 * Перед проксированием валидирует JWT-токен из заголовка Authorization.
 *
 * @module proxy/users
 */

import { Elysia } from "elysia";
import { config } from "../config";
import { validateJwt } from "../middleware/jwt.middleware";

export const usersProxy = new Elysia({ prefix: "/api/v1/users" }).all(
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

    /** Шаг 2: Формирование пути для auth-service (где живут юзеры) */
    const usersPath = path.replace("/api/v1/users", "/users");
    const targetUrl = `${config.authServiceUrl}${usersPath}`;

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
        `Ошибка проксирования на auth-service (users API) (${targetUrl}):`,
        error
      );

      return new Response(
        JSON.stringify({
          success: false,
          message: "Users API недоступен",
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
