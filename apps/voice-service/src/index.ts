/**
 * Точка входа Voice Service
 *
 * Инициализирует и запускает HTTP-сервер Voice Service.
 * Обслуживает запросы на подключение к голосовым/видео каналам
 * и приём вебхуков от LiveKit Server.
 *
 * Функциональность:
 * - Генерация LiveKit-токенов для подключения к WebRTC-комнатам
 * - Обработка вебхуков LiveKit (participant_joined/left)
 * - Публикация состояния участников через Redis Pub/Sub
 *
 * Управление медиапотоками (микрофон, камера, демонстрация экрана)
 * осуществляется на стороне клиента через LiveKit Client SDK.
 *
 * @module index
 */

import { Elysia } from "elysia";
import { voiceRoutes } from "./routes/voice.routes";
import { webhookRoutes } from "./routes/webhook.routes";
import { config } from "./config";

/**
 * Экземпляр Elysia-приложения Voice Service.
 *
 * Подключает:
 * - Маршруты голосовых каналов (/channels/:channelId/join)
 * - Маршруты вебхуков LiveKit (/webhook/livekit)
 * - Health check (/health)
 */
const app = new Elysia()
  /** Маршрут проверки работоспособности */
  .get("/health", () => ({
    status: "ok",
    service: "voice-service",
    timestamp: new Date().toISOString(),
  }))

  /** Маршруты голосовых каналов */
  .use(voiceRoutes)

  /** Маршруты вебхуков LiveKit */
  .use(webhookRoutes)

  /** Запуск HTTP-сервера */
  .listen(config.port);

console.log(
  `Voice Service запущен на http://localhost:${app.server?.port}`
);

/** Экспорт приложения для тестирования */
export { app };
