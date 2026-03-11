/**
 * Search Service — микросервис полнотекстового поиска
 *
 * Отвечает за:
 * - Инициализацию индекса в Elasticsearch
 * - Подписку на шину сообщений (Redis) для асинхронной индексации
 * - Предоставление REST API для поиска с учетом прав пользователя
 *
 * @module index
 */

import { Elysia } from "elysia";
import { swagger } from "@elysiajs/swagger";
import { config } from "./config";
import { initElasticsearch } from "./lib/elasticsearch";
import { initRedisWorker } from "./lib/redis";
import { searchRoutes } from "./routes/search.routes";
import { HttpStatus } from "@avangard/types";

/** Инициализация хранилищ и воркера перед стартом маршрутов */
async function bootstrap() {
  try {
    await initElasticsearch();
    initRedisWorker();
  } catch (err) {
    console.error("❌ Фатальная ошибка при инициализации Search Service:", err);
    process.exit(1);
  }
}

bootstrap();

/**
 * Создание и настройка приложения Elysia.
 * Подключение маршрутов поиска и базового обработчика 404.
 */
const app = new Elysia()
  /** Подключение Swagger документации */
  .use(
    swagger({
      path: "/docs",
      documentation: {
        info: {
          title: "Avangard Search API",
          version: "1.0.0",
          description: "API для полнотекстового поиска сообщений",
        },
      },
    })
  )
  .use(searchRoutes)
  .all("*", ({ set }) => {
    set.status = HttpStatus.NOT_FOUND;
    return {
      success: false,
      message: "Маршрут не найден в Search Service",
      code: "NOT_FOUND",
    };
  })
  .listen(config.port, () => {
    console.log(`🔍 Search Service успешно запущен на порту ${config.port}`);
  });

export type App = typeof app;
