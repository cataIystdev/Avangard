/**
 * Модуль конфигурации WebSocket Gateway
 *
 * Загружает переменные окружения для работы WS Gateway:
 * порт, JWT-секрет, Redis, URL core-service.
 *
 * @module config
 */

/**
 * Конфигурация WebSocket Gateway.
 */
export const config = {
  /** Порт WebSocket-сервера */
  port: parseInt(process.env.WS_GATEWAY_PORT ?? "3004", 10),

  /** Секрет для валидации JWT-токенов (тот же, что в auth-service) */
  jwtSecret: process.env.JWT_SECRET ?? "",

  /** URL Redis для Pub/Sub подписки на события каналов */
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6380",

  /** URL Core Service для получения списка каналов пользователя */
  coreServiceUrl: process.env.CORE_SERVICE_URL ?? "http://localhost:3002",
} as const;
