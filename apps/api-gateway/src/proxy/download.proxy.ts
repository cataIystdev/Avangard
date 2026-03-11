/**
 * Proxy для скачивания внешних файлов (обход CORS)
 *
 * Эндпоинт: GET /api/v1/proxy/download?url=<encoded_url>
 *
 * Клиент не может напрямую скачать кросс-доменные изображения
 * (CORS-политика блокирует fetch, canvas taint, etc.).
 * Этот proxy делает запрос server-side и возвращает файл
 * с заголовком Content-Disposition: attachment.
 *
 * Безопасность:
 * - Требует JWT-аутентификации
 * - Разрешены только URL с протоколом http/https
 * - Лимит размера файла: 50MB
 * - Timeout: 15 секунд
 *
 * @module proxy/download
 */

import { Elysia } from "elysia";
import { validateJwt } from "../middleware/jwt.middleware";

/** Максимальный размер файла (50MB) */
const MAX_SIZE = 50 * 1024 * 1024;

/** Timeout запроса (15 секунд) */
const FETCH_TIMEOUT = 15_000;

export const downloadProxy = new Elysia().get(
  "/api/v1/proxy/download",
  async ({ request, query }) => {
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
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    const url = query.url;
    if (!url) {
      return new Response(
        JSON.stringify({ success: false, message: "Параметр url обязателен" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    /** Шаг 2: Валидация URL */
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      return new Response(
        JSON.stringify({ success: false, message: "Невалидный URL" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return new Response(
        JSON.stringify({ success: false, message: "Разрешены только HTTP/HTTPS URL" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    /** Шаг 3: Серверный fetch */
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

      const response = await fetch(url, {
        signal: controller.signal,
        headers: { "User-Agent": "Avangard-Proxy/1.0" },
      });

      clearTimeout(timeout);

      if (!response.ok) {
        return new Response(
          JSON.stringify({ success: false, message: `Upstream ответил ${response.status}` }),
          { status: 502, headers: { "Content-Type": "application/json" } }
        );
      }

      /** Проверка размера */
      const contentLength = response.headers.get("content-length");
      if (contentLength && parseInt(contentLength) > MAX_SIZE) {
        return new Response(
          JSON.stringify({ success: false, message: "Файл слишком большой (макс 50MB)" }),
          { status: 413, headers: { "Content-Type": "application/json" } }
        );
      }

      /** Определение имени файла и MIME */
      const pathname = parsedUrl.pathname;
      let filename = pathname.split("/").pop() || "download";
      // Добавить расширение если нет
      if (!filename.includes(".")) {
        const ct = response.headers.get("content-type") || "";
        if (ct.includes("png")) filename += ".png";
        else if (ct.includes("gif")) filename += ".gif";
        else if (ct.includes("webp")) filename += ".webp";
        else if (ct.includes("svg")) filename += ".svg";
        else filename += ".jpg";
      }
      const contentType = response.headers.get("content-type") || "application/octet-stream";

      /** Шаг 4: Возврат с Content-Disposition: attachment */
      return new Response(response.body, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "no-cache",
        },
      });
    } catch (err) {
      const message = err instanceof Error && err.name === "AbortError"
        ? "Таймаут запроса (15 сек)"
        : "Не удалось загрузить файл";
      const status = err instanceof Error && err.name === "AbortError" ? 504 : 502;

      return new Response(
        JSON.stringify({ success: false, message }),
        { status, headers: { "Content-Type": "application/json" } }
      );
    }
  }
);
