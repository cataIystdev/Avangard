/**
 * Схема таблицы переопределений прав для категорий
 *
 * Определяет структуру таблицы `category_overwrites` в PostgreSQL через Drizzle ORM.
 * Переопределения на уровне категории применяются ко всем каналам внутри неё,
 * если у канала нет собственных переопределений (channel_overwrites).
 *
 * Структура идентична channel_overwrites, но target привязан к categories.
 *
 * Связи:
 * - category_id -> categories.id (CASCADE)
 *
 * @module schema/category-overwrites
 */

import {
  pgTable,
  uuid,
  varchar,
  bigint,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { categories } from "./categories";

/**
 * Таблица `category_overwrites` -- переопределения прав на уровне категории.
 *
 * | Поле         | Тип        | Ограничения                   | Описание                  |
 * |:------------ |:---------- |:----------------------------- |:------------------------- |
 * | id           | uuid       | PK, gen_random_uuid()         | Уникальный ID             |
 * | category_id  | uuid       | FK -> categories.id CASC, NN  | Целевая категория         |
 * | subject_id   | uuid       | NN                            | ID роли или пользователя  |
 * | subject_type | varchar(10)| NN                            | Тип: ROLE или MEMBER      |
 * | allow        | bigint     | Default 0, NN                 | Разрешенные биты          |
 * | deny         | bigint     | Default 0, NN                 | Запрещенные биты          |
 */
export const categoryOverwrites = pgTable(
  "category_overwrites",
  {
    /**
     * Уникальный идентификатор переопределения.
     */
    id: uuid("id").defaultRandom().primaryKey(),

    /**
     * Идентификатор категории, для которой действует переопределение.
     * При удалении категории все её переопределения удаляются каскадно.
     */
    categoryId: uuid("category_id")
      .references(() => categories.id, { onDelete: "cascade" })
      .notNull(),

    /**
     * Идентификатор субъекта переопределения.
     * Может ссылаться на roles.id (ROLE) или users.id (MEMBER).
     */
    subjectId: uuid("subject_id").notNull(),

    /**
     * Тип субъекта: ROLE или MEMBER.
     */
    subjectType: varchar("subject_type", { length: 10 }).notNull(),

    /**
     * Битовая маска явно разрешенных прав.
     */
    allow: bigint("allow", { mode: "number" }).default(0).notNull(),

    /**
     * Битовая маска явно запрещенных прав.
     */
    deny: bigint("deny", { mode: "number" }).default(0).notNull(),
  },
  (table) => [
    /**
     * Уникальный индекс: один субъект -- одно переопределение на категорию.
     */
    uniqueIndex("category_overwrites_category_subject_idx").on(
      table.categoryId,
      table.subjectId
    ),

    /**
     * Индекс для быстрого получения всех переопределений категории.
     */
    index("category_overwrites_category_id_idx").on(table.categoryId),
  ]
);

/**
 * Тип данных для операции INSERT в таблицу `category_overwrites`.
 */
export type NewCategoryOverwrite = typeof categoryOverwrites.$inferInsert;

/**
 * Тип данных для операции SELECT из таблицы `category_overwrites`.
 */
export type CategoryOverwrite = typeof categoryOverwrites.$inferSelect;
