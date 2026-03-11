/**
 * Расположение: apps/api-gateway/src/proxy/storage.proxy.ts
 *
 * Модуль проксирования запросов к Storage Service
 *
 * Реализует reverse proxy для маршрутов `/api/v1/storage/*`.
 * Перед проксированием валидирует JWT-токен из заголовка Authorization.
 * При успешной валидации проксирует тело запроса как ReadableStream,
 * чтобы поддерживать загрузку файлов большого размера без загрузки в память.
 *
 * @module proxy/storage
 */

import { Elysia } from "elysia";
import { config } from "../config";
import { validateJwt } from "../middleware/jwt.middleware";

export const storageProxy = new Elysia({ prefix: "/api/v1/storage" }).all(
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

    /** Шаг 2: Формирование пути для storage-service */
    const url = new URL(request.url);
    const storagePath = path.replace("/api/v1/storage", "");
    const targetUrl = `${config.storageServiceUrl}${storagePath}${url.search}`;

    /** Шаг 3: Подготовка заголовков */
    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.set("X-User-Id", jwtResult.userId);

    try {
      /** 
       * Шаг 4: Проксирование
       * request.body — это ReadableStream, что позволяет стримить 
       * multipart/form-data без помещения всего файла в память
       */
      const response = await fetch(targetUrl, {
        method: request.method,
        headers,
        body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
        // дуплекс нужен для стриминга тела
        // @ts-ignore
        duplex: "half", 
      });

      return new Response(response.body, {
        status: response.status,
        headers: response.headers,
      });
    } catch (error) {
      console.error(
        `Ошибка проксирования на storage-service (${targetUrl}):`,
        error
      );

      return new Response(
        JSON.stringify({
          success: false,
          message: "Storage Service недоступен",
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
