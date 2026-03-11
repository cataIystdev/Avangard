/**
 * Скрипт применения миграций базы данных
 *
 * Запускается командой `bun run db:migrate` из корня монорепо.
 * Применяет все сгенерированные через `drizzle-kit generate` миграции
 * к базе данных PostgreSQL.
 *
 * Миграции берутся из директории `drizzle/` в корне пакета db.
 * Путь вычисляется через `import.meta.dir`, что гарантирует корректную
 * работу независимо от текущей рабочей директории.
 *
 * @module migrate
 */

import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { resolve } from "path";

/**
 * URL подключения к PostgreSQL для миграций.
 * Считывается из переменной окружения DATABASE_URL.
 */
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error(
    "❌ Переменная окружения DATABASE_URL не задана. " +
      "Укажите строку подключения к PostgreSQL в файле .env"
  );
  process.exit(1);
}

/**
 * Абсолютный путь к директории с файлами миграций.
 *
 * Вычисляется относительно расположения текущего скрипта (src/),
 * поднимаясь на уровень выше к корню пакета db, затем в drizzle/.
 * Это гарантирует корректный путь независимо от CWD при запуске.
 */
const migrationsPath = resolve(import.meta.dir, "../drizzle");

/**
 * Основная функция применения миграций.
 *
 * Создаёт отдельное подключение к БД с `max: 1` (одно соединение),
 * применяет все ожидающие миграции и закрывает соединение.
 *
 * При успехе выводит сообщение в консоль.
 * При ошибке — выводит ошибку и завершает процесс с кодом 1.
 */
async function runMigrations(): Promise<void> {
  console.log("🔄 Запуск миграций базы данных...");
  console.log(`📁 Директория миграций: ${migrationsPath}`);

  /**
   * Подключение для миграций.
   * Используется одно соединение, так как миграции выполняются последовательно.
   */
  const migrationConnection = postgres(databaseUrl!, { max: 1 });
  const db = drizzle(migrationConnection);

  try {
    await migrate(db, { migrationsFolder: migrationsPath });
    console.log("✅ Миграции успешно применены");
  } catch (error) {
    console.error("❌ Ошибка при применении миграций:", error);
    process.exit(1);
  } finally {
    await migrationConnection.end();
  }
}

/* Запуск миграций */
runMigrations();

