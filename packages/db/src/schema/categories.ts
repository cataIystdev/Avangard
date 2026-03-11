/**
 * Схема таблицы категорий каналов
 *
 * Определяет структуру таблицы `categories` в PostgreSQL через Drizzle ORM.
 * Категория -- группа каналов внутри сервера (аналог "Category" в Discord).
 * Используется для логической организации каналов.
 *
 * Связи:
 * - server_id -> servers.id (CASCADE: удаление сервера удаляет все категории)
 * - Обратные: channels (каналы внутри категории)
 *
 * @module schema/categories
 */

import {
  pgTable,
  uuid,
  varchar,
  integer,
  index,
} from "drizzle-orm/pg-core";
import { servers } from "./servers";

/**
 * Таблица `categories` -- категории каналов на сервере.
 *
 * | Поле      | Тип          | Ограничения                     | Описание           |
 * |:--------- |:------------ |:------------------------------- |:------------------ |
 * | id        | uuid         | PK, default gen_random_uuid()   | Уникальный ID      |
 * | server_id | uuid         | FK -> servers.id CASCADE, NN    | ID сервера         |
 * | name      | varchar(100) | Not Null                        | Название категории |
 * | position  | integer      | Default 0, Not Null             | Порядковый номер   |
 */
export const categories = pgTable(
  "categories",
  {
    /**
     * Уникальный идентификатор категории.
     */
    id: uuid("id").defaultRandom().primaryKey(),

    /**
     * Идентификатор сервера, которому принадлежит категория.
     * При удалении сервера все его категории удаляются каскадно.
     */
    serverId: uuid("server_id")
      .references(() => servers.id, { onDelete: "cascade" })
      .notNull(),

    /**
     * Название категории.
     * Отображается в списке каналов как заголовок группы.
     */
    name: varchar("name", { length: 100 }).notNull(),

    /**
     * Порядковый номер для сортировки категорий на сервере.
     * Категории с меньшим значением отображаются выше.
     */
    position: integer("position").default(0).notNull(),
  },
  (table) => [
    /**
     * Индекс для быстрого получения всех категорий конкретного сервера.
     */
    index("categories_server_id_idx").on(table.serverId),
  ]
);

/**
 * Тип данных для операции INSERT в таблицу `categories`.
 */
export type NewCategory = typeof categories.$inferInsert;

/**
 * Тип данных для операции SELECT из таблицы `categories`.
 */
export type Category = typeof categories.$inferSelect;
