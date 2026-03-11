/**
 * Схема таблицы пользователей
 *
 * Определяет структуру таблицы `users` в PostgreSQL через Drizzle ORM.
 * Таблица хранит основные данные пользователей мессенджера Avangard:
 * учётные данные, профиль и метаданные.
 *
 * Связи (relations):
 * - На данном этапе таблица `users` является корневой и не имеет связей.
 * - В последующих фазах будут добавлены связи с таблицами
 *   серверов, каналов, сообщений и ролей.
 *
 * @module schema/users
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Таблица `users` — пользователи мессенджера Avangard.
 *
 * | Поле          | Тип              | Ограничения                        | Описание              |
 * |:------------- |:---------------- |:---------------------------------- |:--------------------- |
 * | id            | uuid             | PK, default gen_random_uuid()      | Уникальный ID         |
 * | username      | varchar(32)      | Unique, Not Null                   | Имя пользователя      |
 * | email         | varchar(255)     | Unique, Not Null                   | Email                 |
 * | password_hash | text             | Not Null                           | Хэш пароля (argon2)   |
 * | avatar_url    | text             | Nullable                           | Ссылка на аватар       |
 * | created_at    | timestamp        | Default now(), Not Null            | Дата создания          |
 */
export const users = pgTable("users", {
  /**
   * Уникальный идентификатор пользователя.
   * Генерируется автоматически функцией PostgreSQL `gen_random_uuid()`.
   */
  id: uuid("id").defaultRandom().primaryKey(),

  /**
   * Имя пользователя (никнейм).
   * Обязательное, уникальное, ограничено 32 символами.
   */
  username: varchar("username", { length: 32 }).unique().notNull(),

  /**
   * Электронная почта пользователя.
   * Обязательная, уникальная, ограничена 255 символами.
   */
  email: varchar("email", { length: 255 }).unique().notNull(),

  /**
   * Хэш пароля.
   * Создаётся через Bun.password.hash() с алгоритмом argon2.
   * Хранится в формате текста без ограничения длины.
   */
  passwordHash: text("password_hash").notNull(),

  /**
   * Ссылка на аватар пользователя.
   * Может быть null — аватар будет добавлен в следующих фазах.
   */
  avatarUrl: text("avatar_url"),

  /**
   * Кастомная SVG-тема профиля пользователя.
   * Хранит URL на санитаризированный SVG-файл в MinIO.
   * Используется для оформления профильной карточки.
   */
  profileThemeSvg: text("profile_theme_svg"),

  /**
   * Дата и время создания аккаунта.
   * Устанавливается автоматически при вставке записи.
   */
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/**
 * Тип данных, выводимый из схемы таблицы `users` для операции INSERT.
 *
 * Используется для типизации данных при создании нового пользователя.
 */
export type NewUser = typeof users.$inferInsert;

/**
 * Тип данных, выводимый из схемы таблицы `users` для операции SELECT.
 *
 * Используется для типизации результатов запросов к таблице.
 */
export type User = typeof users.$inferSelect;
