/**
 * Точка входа API Gateway
 *
 * Инициализирует и запускает API Gateway -- единую точку входа
 * для всех клиентских запросов к микросервисам Avangard.
 *
 * Gateway выполняет:
 * - Проксирование запросов на auth-service (без JWT-проверки)
 * - Проксирование запросов на core-service (с JWT-проверкой)
 * - Проксирование запросов на messages-service (с JWT-проверкой)
 * - Health check
 *
 * @module index
 */

import { Elysia } from "elysia";
import { authProxy } from "./proxy/auth.proxy";
import { coreProxy } from "./proxy/core.proxy";
import { inviteProxy } from "./proxy/invite.proxy";
import { messagesProxy } from "./proxy/messages.proxy";
import { storageProxy } from "./proxy/storage.proxy";
import { usersProxy } from "./proxy/users.proxy";
import { searchProxy } from "./proxy/search.proxy";
import { voiceProxy } from "./proxy/voice.proxy";
import { boardProxy } from "./proxy/board.proxy";
import { downloadProxy } from "./proxy/download.proxy";
import { healthRoutes } from "./routes/health.routes";
import { config } from "./config";

/**
 * Экземпляр Elysia-приложения API Gateway.
 *
 * Подключает:
 * - Health check (`/health`)
 * - Reverse proxy для auth-service (`/api/v1/auth/*`)
 * - Reverse proxy для core-service (`/api/v1/core/*`, с JWT)
 * - Reverse proxy для messages-service (`/api/v1/messages/*`, с JWT)
 * - Reverse proxy для invite-ссылок (`/api/v1/invites/*`, GET без JWT / POST с JWT)
 */
const app = new Elysia()
  /** Подключение маршрутов проверки работоспособности */
  .use(healthRoutes)

  /** Подключение proxy для auth-service (без JWT) */
  .use(authProxy)

  /** Подключение proxy для core-service (с JWT) */
  .use(coreProxy)

  /** Подключение proxy для invite-ссылок (GET без JWT / POST с JWT) */
  .use(inviteProxy)

  /** Подключение proxy для messages-service (с JWT) */
  .use(messagesProxy)

  /** Подключение proxy для storage-service (с JWT) */
  .use(storageProxy)

  /** Подключение proxy для auth-service users API (с JWT) */
  .use(usersProxy)

  /** Подключение proxy для search-service (с JWT) */
  .use(searchProxy)

  /** Подключение proxy для voice-service (с JWT / без JWT) */
  .use(voiceProxy)

  /** Подключение proxy для board-service (Kanban-доски, с JWT) */
  .use(boardProxy)

  /** Подключение proxy для скачивания внешних файлов (обход CORS) */
  .use(downloadProxy)

  /** Запуск HTTP-сервера */
  .listen(config.port);

console.log(
  `API Gateway запущен на http://localhost:${app.server?.port}`
);

/** Экспорт приложения для тестирования */
export default app;
