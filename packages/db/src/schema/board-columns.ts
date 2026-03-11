/**
 * Схема таблицы колонок Kanban-досок
 *
 * Определяет структуру таблицы `board_columns` в PostgreSQL через Drizzle ORM.
 * Колонка принадлежит доске и содержит карточки, упорядоченные по позиции.
 *
 * Связи:
 * - board_id -> boards.id (CASCADE: удаление доски удаляет все колонки)
 *
 * @module schema/board-columns
 */

import {
  pgTable,
  uuid,
  varchar,
  integer,
  index,
} from "drizzle-orm/pg-core";
import { boards } from "./boards";

/**
 * Таблица `board_columns` -- колонки Kanban-досок.
 *
 * | Поле     | Тип          | Ограничения                   | Описание               |
 * |:-------- |:------------ |:----------------------------- |:---------------------- |
 * | id       | uuid         | PK, default gen_random_uuid() | Уникальный ID          |
 * | board_id | uuid         | FK -> boards.id CASCADE, NN   | ID доски               |
 * | name     | varchar(100) | Not Null                      | Название колонки       |
 * | position | integer      | Default 0, Not Null           | Порядковый номер       |
 */
export const boardColumns = pgTable(
  "board_columns",
  {
    /**
     * Уникальный идентификатор колонки.
     */
    id: uuid("id").defaultRandom().primaryKey(),

    /**
     * Идентификатор доски, которой принадлежит колонка.
     * При удалении доски все её колонки удаляются каскадно.
     */
    boardId: uuid("board_id")
      .references(() => boards.id, { onDelete: "cascade" })
      .notNull(),

    /**
     * Название колонки (например: "Бэклог", "В работе", "Готово").
     */
    name: varchar("name", { length: 100 }).notNull(),

    /**
     * Порядковый номер для сортировки колонок внутри доски.
     * Колонки с меньшим значением отображаются левее.
     */
    position: integer("position").default(0).notNull(),
  },
  (table) => [
    /**
     * Индекс для быстрого получения всех колонок конкретной доски.
     */
    index("board_columns_board_id_idx").on(table.boardId),
  ]
);

/**
 * Тип данных для операции INSERT в таблицу `board_columns`.
 */
export type NewBoardColumn = typeof boardColumns.$inferInsert;

/**
 * Тип данных для операции SELECT из таблицы `board_columns`.
 */
export type BoardColumn = typeof boardColumns.$inferSelect;
