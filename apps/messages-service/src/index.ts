/**
 * Точка входа Messages Service
 *
 * Инициализирует и запускает Messages Service -- микросервис
 * для хранения и доставки сообщений через ScyllaDB и Redis Pub/Sub.
 *
 * Последовательность запуска:
 * 1. Подключение к ScyllaDB (без keyspace)
 * 2. Инициализация keyspace и таблицы messages
 * 3. Подключение к ScyllaDB с keyspace
 * 4. Запуск Elysia HTTP-сервера
 *
 * @module index
 */

import { Elysia } from "elysia";
import { connectScylla, connectScyllaKeyspace } from "./lib/scylla";
import { initScyllaSchema } from "./lib/init-schema";
import { messageRoutes } from "./routes/message.routes";
import { config } from "./config";
import { MessageServiceError } from "./errors";

/**
 * Инициализация ScyllaDB и запуск HTTP-сервера.
 */
async function bootstrap(): Promise<void> {
  /** Шаг 1: Подключение к ScyllaDB */
  await connectScylla();

  /** Шаг 2: Инициализация keyspace и таблицы */
  await initScyllaSchema();

  /** Шаг 3: Подключение к keyspace */
  await connectScyllaKeyspace();

  /** Шаг 4: Создание и запуск Elysia-приложения */
  const app = new Elysia()
    /**
     * Глобальный обработчик ошибок.
     */
    .onError(({ error, set }) => {
      if (error instanceof MessageServiceError) {
        set.status = error.statusCode;
        return {
          success: false,
          message: error.message,
          code: error.code,
        };
      }

      console.error("Необработанная ошибка:", error);
      set.status = 500;
      return {
        success: false,
        message: "Внутренняя ошибка сервера",
        code: "INTERNAL_ERROR",
      };
    })

    /**
     * Health check -- проверка работоспособности сервиса.
     */
    .get("/health", () => ({
      status: "ok",
      service: "messages-service",
      timestamp: new Date().toISOString(),
    }))

    /** Подключение маршрутов сообщений */
    .use(messageRoutes)

    /** Запуск HTTP-сервера */
    .listen(config.port);

  console.log(
    `Messages Service запущен на http://localhost:${app.server?.port}`
  );
}

/** Запуск с обработкой критических ошибок */
bootstrap().catch((error) => {
  console.error("Критическая ошибка запуска Messages Service:", error);
  process.exit(1);
});
