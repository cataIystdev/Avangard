/**
 * Конфигурация Drizzle Kit
 *
 * Используется для генерации и применения миграций через CLI:
 * - `bunx drizzle-kit generate` — генерация SQL-миграций из схемы
 * - `bunx drizzle-kit push` — прямое применение схемы к БД (для разработки)
 * - `bunx drizzle-kit studio` — визуальный интерфейс для работы с БД
 *
 * @module drizzle.config
 */

import { defineConfig } from "drizzle-kit";

export default defineConfig({
  /** Диалект базы данных */
  dialect: "postgresql",

  /** Путь к файлам схемы */
  schema: "./src/schema/index.ts",

  /** Директория для сгенерированных миграций */
  out: "./drizzle",

  /** Параметры подключения к БД */
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },

  /** Подробный вывод при генерации миграций */
  verbose: true,

  /** Строгий режим — требует подтверждения при деструктивных изменениях */
  strict: true,
});
