/**
 * Модуль подключения к базе данных
 *
 * Создаёт singleton-подключение к PostgreSQL через драйвер `postgres`
 * и инициализирует Drizzle ORM. Экспортирует экземпляр `db` для использования
 * во всех сервисах и объект `connection` для управления соединением.
 *
 * Переменная окружения `DATABASE_URL` обязательна для подключения.
 *
 * @module connection
 */

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * URL подключения к PostgreSQL.
 *
 * Считывается из переменной окружения `DATABASE_URL`.
 * При отсутствии переменной выбрасывается ошибка при создании подключения.
 */
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "Переменная окружения DATABASE_URL не задана. " +
      "Укажите строку подключения к PostgreSQL в файле .env"
  );
}

/**
 * Клиент подключения к PostgreSQL.
 *
 * Используется как транспорт для Drizzle ORM.
 * Параметр `max: 10` ограничивает пул соединений.
 * Параметр `idle_timeout: 20` закрывает неиспользуемые соединения через 20 секунд.
 */
export const connection = postgres(databaseUrl, {
  max: 10,
  idle_timeout: 20,
});

/**
 * Экземпляр Drizzle ORM для выполнения запросов к БД.
 *
 * Использует все определённые схемы для типобезопасных запросов.
 *
 * @example
 * ```typescript
 * import { db } from "@avangard/db";
 * import { users } from "@avangard/db/schema";
 *
 * const allUsers = await db.select().from(users);
 * ```
 */
export const db = drizzle(connection, { schema });
