/**
 * Модуль проксирования запросов к invite-эндпоинтам Core Service
 *
 * Реализует reverse proxy для маршрутов `/api/v1/invites/*`.
 * - GET /invites/:code — публичный (без авторизации)
 * - POST /invites/:code/join — требует JWT
 *
 * @module proxy/invite
 */

import { Elysia } from "elysia";
import { config } from "../config";
import { validateJwt } from "../middleware/jwt.middleware";

/**
 * Проксирование invite-запросов к Core Service.
 *
 * GET /invites/:code — публичный, без проверки JWT.
 * POST /invites/:code/join — требует валидный JWT.
 */
export const inviteProxy = new Elysia({ prefix: "/api/v1/invites" }).all(
  "/*",
  async ({ request, path }) => {
    const isGet = request.method === "GET";

    /** Для POST — требуется JWT */
    if (!isGet) {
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

      /** Проксирование с X-User-Id */
      const corePath = path.replace("/api/v1", "");
      const targetUrl = `${config.coreServiceUrl}${corePath}`;
      const headers = new Headers(request.headers);
      headers.delete("host");
      headers.set("X-User-Id", jwtResult.userId);

      const body = await request.clone().text();

      try {
        const response = await fetch(targetUrl, {
          method: request.method,
          headers,
          body: body || undefined,
        });
        const responseBody = await response.text();
        return new Response(responseBody, {
          status: response.status,
          headers: new Headers(response.headers),
        });
      } catch (error) {
        console.error(`Ошибка проксирования invite (${targetUrl}):`, error);
        return new Response(
          JSON.stringify({ success: false, message: "Core Service недоступен", code: "SERVICE_UNAVAILABLE" }),
          { status: 502, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    /** GET — публичный, без JWT */
    const corePath = path.replace("/api/v1", "");
    const targetUrl = `${config.coreServiceUrl}${corePath}`;
    const headers = new Headers(request.headers);
    headers.delete("host");

    try {
      const response = await fetch(targetUrl, {
        method: "GET",
        headers,
      });
      const responseBody = await response.text();
      return new Response(responseBody, {
        status: response.status,
        headers: new Headers(response.headers),
      });
    } catch (error) {
      console.error(`Ошибка проксирования invite (${targetUrl}):`, error);
      return new Response(
        JSON.stringify({ success: false, message: "Core Service недоступен", code: "SERVICE_UNAVAILABLE" }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      );
    }
  }
);
