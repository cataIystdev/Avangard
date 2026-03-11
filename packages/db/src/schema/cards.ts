/**
 * Схема таблицы карточек Kanban-досок
 *
 * Определяет структуру таблицы `cards` в PostgreSQL через Drizzle ORM.
 * Карточка принадлежит колонке и может быть назначена на пользователя.
 *
 * Связи:
 * - column_id -> board_columns.id (CASCADE: удаление колонки удаляет все карточки)
 * - assignee_id -> users.id (SET NULL: удаление пользователя снимает назначение)
 *
 * @module schema/cards
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { boardColumns } from "./board-columns";
import { users } from "./users";

/**
 * Таблица `cards` -- карточки Kanban-досок.
 *
 * | Поле        | Тип          | Ограничения                         | Описание              |
 * |:----------- |:------------ |:----------------------------------- |:--------------------- |
 * | id          | uuid         | PK, default gen_random_uuid()       | Уникальный ID         |
 * | column_id   | uuid         | FK -> board_columns.id CASCADE, NN  | ID колонки            |
 * | title       | varchar(200) | Not Null                            | Заголовок карточки    |
 * | description | text         | Nullable                            | Описание задачи       |
 * | position    | integer      | Default 0, Not Null                 | Порядковый номер      |
 * | assignee_id | uuid         | FK -> users.id SET NULL, Nullable   | Исполнитель           |
 * | created_at  | timestamp    | Default now(), Not Null             | Дата создания         |
 */
export const cards = pgTable(
  "cards",
  {
    /**
     * Уникальный идентификатор карточки.
     */
    id: uuid("id").defaultRandom().primaryKey(),

    /**
     * Идентификатор колонки, в которой находится карточка.
     * При удалении колонки все её карточки удаляются каскадно.
     */
    columnId: uuid("column_id")
      .references(() => boardColumns.id, { onDelete: "cascade" })
      .notNull(),

    /**
     * Заголовок карточки.
     * Краткое описание задачи, отображаемое на доске.
     */
    title: varchar("title", { length: 200 }).notNull(),

    /**
     * Подробное описание задачи.
     * Может содержать форматированный текст, чек-листы и т.д.
     */
    description: text("description"),

    /**
     * Порядковый номер для сортировки карточек внутри колонки.
     * Карточки с меньшим значением отображаются выше.
     */
    position: integer("position").default(0).notNull(),

    /**
     * Идентификатор пользователя, которому назначена карточка.
     * Nullable: карточка может быть не назначена.
     * При удалении пользователя устанавливается в NULL.
     */
    assigneeId: uuid("assignee_id").references(() => users.id, {
      onDelete: "set null",
    }),

    /**
     * Дата и время создания карточки.
     */
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    /**
     * Индекс для быстрого получения всех карточек конкретной колонки.
     */
    index("cards_column_id_idx").on(table.columnId),

    /**
     * Индекс для быстрого поиска карточек, назначенных на пользователя.
     */
    index("cards_assignee_id_idx").on(table.assigneeId),
  ]
);

/**
 * Тип данных для операции INSERT в таблицу `cards`.
 */
export type NewCard = typeof cards.$inferInsert;

/**
 * Тип данных для операции SELECT из таблицы `cards`.
 */
export type Card = typeof cards.$inferSelect;
