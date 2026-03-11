/**
 * Модуль конфигурации Messages Service
 *
 * Загружает и валидирует переменные окружения, необходимые
 * для работы сервиса: порт, ScyllaDB, Redis, URL core-service.
 *
 * @module config
 */

/**
 * Конфигурация Messages Service.
 *
 * Значения загружаются из переменных окружения.
 * При отсутствии обязательных переменных -- используются значения по умолчанию
 * для локальной разработки.
 */
export const config = {
  /** Порт HTTP-сервера Messages Service */
  port: parseInt(process.env.MESSAGES_SERVICE_PORT ?? "3003", 10),

  /** Хосты ScyllaDB (через запятую) */
  scyllaHosts: (process.env.SCYLLA_HOSTS ?? "localhost:9042").split(","),

  /** Имя keyspace ScyllaDB для хранения сообщений */
  scyllaKeyspace: process.env.SCYLLA_KEYSPACE ?? "avangard_messages",

  /** URL Redis для Pub/Sub публикации событий */
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6380",

  /** URL Core Service для проверки доступа к каналам */
  coreServiceUrl: process.env.CORE_SERVICE_URL ?? "http://localhost:3002",
} as const;
