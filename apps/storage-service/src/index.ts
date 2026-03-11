/**
 * Storage Service — микросервис для загрузки файлов
 *
 * Отвечает за:
 * - Инициализацию S3-совместимого хранилища (MinIO)
 * - Прием файлов (аватарки, вложения) и их валидацию (размер, MIME)
 * - Загрузку файлов в бакеты `avatars` и `attachments`
 * - Возврат публичных URL
 *
 * @module index
 */

import { Elysia } from "elysia";
import { config } from "./config";
import { initBuckets } from "./lib/s3";
import { uploadRoutes } from "./routes/upload.routes";
import { HttpStatus } from "@avangard/types";

/** Инициализация бакетов перед стартом маршрутов */
initBuckets().catch((err) => {
  console.error("❌ Фатальная ошибка при инициализации бакетов MinIO:", err);
  process.exit(1);
});

/**
 * Создание и настройка приложения Elysia.
 * Подключение маршрутов загрузки и базового обработчика 404.
 */
const app = new Elysia()
  .use(uploadRoutes)
  .all("*", ({ set }) => {
    set.status = HttpStatus.NOT_FOUND;
    return {
      success: false,
      message: "Маршрут не найден в Storage Service",
      code: "NOT_FOUND",
    };
  })
  .listen(config.port, () => {
    console.log(`📦 Storage Service успешно запущен на порту ${config.port}`);
  });

export type App = typeof app;
