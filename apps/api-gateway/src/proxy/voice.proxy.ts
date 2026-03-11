/**
 * Модуль проксирования запросов к Voice Service
 *
 * Реализует два режима проксирования:
 * 1. /api/v1/voice/channels/* -- с JWT-валидацией и пробросом X-User-Id
 *    (для клиентских запросов подключения к голосовым каналам)
 * 2. /api/v1/voice/webhook/* -- без JWT-валидации
 *    (для вебхуков от LiveKit Server, авторизация через подпись LiveKit)
 *
 * @module proxy/voice
 */

import { Elysia } from "elysia";
import { config } from "../config";
import { validateJwt } from "../middleware/jwt.middleware";

/**
 * Общая функция проксирования запросов к Voice Service.
 *
 * @param targetPath - Путь на Voice Service
 * @param request - Исходный запрос
 * @param extraHeaders - Дополнительные заголовки
 * @returns Ответ от Voice Service
 */
async function proxyToVoice(
  targetPath: string,
  request: Request,
  extraHeaders: Record<string, string> = {}
): Promise<Response> {
  const targetUrl = `${config.voiceServiceUrl}${targetPath}`;

  const headers = new Headers(request.headers);
  headers.delete("host");

  for (const [key, value] of Object.entries(extraHeaders)) {
    headers.set(key, value);
  }

  const hasBody = !["GET", "HEAD"].includes(request.method);
  const body = hasBody ? await request.clone().text() : undefined;

  try {
    const response = await fetch(targetUrl, {
      method: request.method,
      headers,
      body,
    });

    const responseBody = await response.text();
    return new Response(responseBody, {
      status: response.status,
      headers: new Headers(response.headers),
    });
  } catch (error) {
    console.error(
      `Ошибка проксирования на voice-service (${targetUrl}):`,
      error
    );

    return new Response(
      JSON.stringify({
        success: false,
        message: "Voice Service недоступен",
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
 * Elysia-плагин проксирования к Voice Service.
 *
 * Содержит два обработчика:
 * - /api/v1/voice/channels/* -- с JWT-валидацией
 * - /api/v1/voice/webhook/* -- без JWT (для вебхуков LiveKit)
 */
export const voiceProxy = new Elysia()
  /**
   * Проксирование запросов к голосовым каналам (с JWT).
   * Перед проксированием валидирует JWT и добавляет X-User-Id.
   */
  .all("/api/v1/voice/channels/*", async ({ request, path }) => {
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

    /** Формирование пути для voice-service */
    const voicePath = path.replace("/api/v1/voice", "");
    return proxyToVoice(voicePath, request, {
      "X-User-Id": jwtResult.userId,
    });
  })

  /**
   * Проксирование вебхуков LiveKit (без JWT).
   * LiveKit использует собственную систему подписей,
   * поэтому API Gateway пропускает запрос без проверки.
   */
  .all("/api/v1/voice/webhook/*", async ({ request, path }) => {
    const voicePath = path.replace("/api/v1/voice", "");
    return proxyToVoice(voicePath, request);
  });
