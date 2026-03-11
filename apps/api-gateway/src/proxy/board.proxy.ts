/**
 * Прокси для Board Service
 *
 * Перенаправляет запросы /api/v1/boards/* в board-service (порт 3008).
 * Перед проксированием валидирует JWT и добавляет X-User-Id.
 *
 * @module proxy/board
 */

import { Elysia } from "elysia";
import { config } from "../config";
import { validateJwt } from "../middleware/jwt.middleware";

/**
 * Общий обработчик проксирования для board-service.
 *
 * Извлекается в функцию, чтобы зарегистрировать на оба маршрута:
 * - `/`  (root: GET /api/v1/boards, POST /api/v1/boards)
 * - `/*` (sub-paths: GET /api/v1/boards/:id, etc.)
 */
async function handleBoardProxy({ request, path }: { request: Request; path: string }) {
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

  try {
    /** Шаг 2: Формируем URL — board-service маршруты под /api/v1/boards, передаём path as-is */
    const url = new URL(request.url);
    const targetUrl = `${config.boardServiceUrl}${path}${url.search}`;

    /** Шаг 3: Клонируем заголовки и добавляем X-User-Id */
    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.set("X-User-Id", jwtResult.userId);

    /** Шаг 4: Извлечение тела запроса */
    const hasBody = !["GET", "HEAD"].includes(request.method);
    const body = hasBody ? await request.clone().text() : undefined;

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
    console.error("Board Proxy Error:", error);
    return new Response(
      JSON.stringify({
        success: false,
        message: "Сервис досок временно недоступен",
        code: "SERVICE_UNAVAILABLE",
      }),
      {
        status: 502,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

/**
 * Плагин проксирования для Board Service.
 *
 * Маршрут: /api/v1/boards/** -> board-service:3008/boards/**
 * Валидация JWT обязательна.
 *
 * Регистрируем ОБА маршрута:
 * - `/`  — для GET/POST /api/v1/boards (Elysia `/*` не ловит root)
 * - `/*` — для GET/POST/PATCH/DELETE /api/v1/boards/:boardId/...
 */
export const boardProxy = new Elysia({ prefix: "/api/v1/boards" })
  .all("/", handleBoardProxy)
  .all("/*", handleBoardProxy);
