/**
 * Модуль проксирования запросов к Auth Service
 *
 * Реализует reverse proxy для маршрутов `/api/v1/auth/*`.
 * Все запросы, начинающиеся с этого префикса, прозрачно перенаправляются
 * на auth-service с сохранением метода, заголовков и тела запроса.
 *
 * Архитектурно закладывается как место для будущего:
 * - Rate Limiting
 * - Валидации JWT для закрытых маршрутов
 * - Агрегации запросов к нескольким сервисам
 *
 * @module proxy/auth
 */

import { Elysia } from "elysia";
import { config } from "../config";

/**
 * Создаёт Elysia-плагин для проксирования запросов к Auth Service.
 *
 * Перехватывает все HTTP-методы (GET, POST, PUT, DELETE, PATCH)
 * на маршрутах `/api/v1/auth/*` и перенаправляет их на auth-service.
 *
 * Алгоритм проксирования:
 * 1. Извлечение оставшегося пути после `/api/v1/auth/`
 * 2. Формирование целевого URL: `AUTH_SERVICE_URL + /auth/ + path`
 * 3. Копирование метода, заголовков и тела запроса
 * 4. Выполнение запроса через `fetch()`
 * 5. Возврат ответа от auth-service клиенту
 *
 * @returns Elysia-плагин с маршрутами проксирования
 */
export const authProxy = new Elysia({ prefix: "/api/v1/auth" })
  /**
   * Обработчик всех запросов к `/api/v1/auth/*`.
   *
   * Wildcard-маршрут перехватывает любой путь после префикса
   * и проксирует его на auth-service.
   */
  .all("/*", async ({ request, path }) => {
    /**
     * Извлечение пути для auth-service.
     *
     * Из полного пути `/api/v1/auth/register` извлекается `/register`,
     * чтобы запрос ушёл на `http://localhost:3001/auth/register`.
     */
    const authPath = path.replace("/api/v1/auth", "/auth");

    /** Формирование целевого URL на auth-service */
    const targetUrl = `${config.authServiceUrl}${authPath}`;

    /**
     * Подготовка заголовков для проксируемого запроса.
     *
     * Копируются все заголовки из оригинального запроса, кроме `host`,
     * который заменяется на адрес auth-service.
     */
    const headers = new Headers(request.headers);
    headers.delete("host");

    /**
     * Извлечение тела запроса.
     *
     * Для методов без тела (GET, HEAD) передаётся `undefined`.
     */
    const hasBody = !["GET", "HEAD"].includes(request.method);
    const body = hasBody ? await request.clone().text() : undefined;

    try {
      /** Выполнение проксированного запроса к auth-service */
      const response = await fetch(targetUrl, {
        method: request.method,
        headers,
        body,
      });

      /**
       * Формирование ответа с сохранением статуса и заголовков
       * от auth-service.
       */
      const responseBody = await response.text();
      const responseHeaders = new Headers(response.headers);

      return new Response(responseBody, {
        status: response.status,
        headers: responseHeaders,
      });
    } catch (error) {
      /**
       * Обработка ошибки при недоступности auth-service.
       *
       * Возвращает 502 Bad Gateway, если auth-service не отвечает.
       */
      console.error(
        `❌ Ошибка проксирования на auth-service (${targetUrl}):`,
        error
      );

      return new Response(
        JSON.stringify({
          success: false,
          message: "Сервис аутентификации недоступен",
          code: "SERVICE_UNAVAILABLE",
        }),
        {
          status: 502,
          headers: { "Content-Type": "application/json" },
        }
      );
    }
  });
