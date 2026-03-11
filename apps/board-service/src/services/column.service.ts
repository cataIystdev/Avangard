/**
 * Бизнес-логика управления колонками Kanban-досок
 *
 * CRUD-операции для таблицы `board_columns`:
 * создание, обновление (имя/позиция), удаление.
 *
 * @module services/column
 */

import { db, boardColumns, eq } from "@avangard/db";
import { publishBoardUpdate } from "../lib/redis";
import { NotFoundError } from "../errors";
import type { IBoardColumn } from "@avangard/types";

/**
 * Создаёт новую колонку в доске.
 *
 * @param boardId - Идентификатор доски
 * @param serverId - Идентификатор сервера (для Redis)
 * @param name - Название колонки
 * @param position - Порядковый номер (необязательный)
 * @returns Созданная колонка
 */
export async function createColumn(
  boardId: string,
  serverId: string,
  name: string,
  position?: number
): Promise<IBoardColumn> {
  /** Если позиция не задана, ставим в конец */
  let pos = position;
  if (pos === undefined) {
    const existing = await db
      .select({ position: boardColumns.position })
      .from(boardColumns)
      .where(eq(boardColumns.boardId, boardId));
    pos = existing.length > 0
      ? Math.max(...existing.map((e) => e.position)) + 1
      : 0;
  }

  const [column] = await db
    .insert(boardColumns)
    .values({ boardId, name, position: pos })
    .returning();

  const result: IBoardColumn = {
    id: column.id,
    boardId: column.boardId,
    name: column.name,
    position: column.position,
  };

  await publishBoardUpdate(serverId, {
    boardId,
    action: "COLUMN_CREATED",
    payload: result,
  });

  return result;
}

/**
 * Обновляет колонку (название и/или позицию).
 *
 * @param columnId - Идентификатор колонки
 * @param serverId - Идентификатор сервера (для Redis)
 * @param boardId - Идентификатор доски (для Redis)
 * @param updates - Поля для обновления
 * @returns Обновлённая колонка
 * @throws NotFoundError -- если колонка не существует
 */
export async function updateColumn(
  columnId: string,
  serverId: string,
  boardId: string,
  updates: { name?: string; position?: number }
): Promise<IBoardColumn> {
  const [column] = await db
    .update(boardColumns)
    .set(updates)
    .where(eq(boardColumns.id, columnId))
    .returning();

  if (!column) {
    throw new NotFoundError("Колонка не найдена");
  }

  const result: IBoardColumn = {
    id: column.id,
    boardId: column.boardId,
    name: column.name,
    position: column.position,
  };

  await publishBoardUpdate(serverId, {
    boardId,
    action: "COLUMN_UPDATED",
    payload: result,
  });

  return result;
}

/**
 * Удаляет колонку и все её карточки (каскадно).
 *
 * @param columnId - Идентификатор колонки
 * @param serverId - Идентификатор сервера (для Redis)
 * @param boardId - Идентификатор доски (для Redis)
 * @throws NotFoundError -- если колонка не существует
 */
export async function deleteColumn(
  columnId: string,
  serverId: string,
  boardId: string
): Promise<void> {
  const [column] = await db
    .select()
    .from(boardColumns)
    .where(eq(boardColumns.id, columnId))
    .limit(1);

  if (!column) {
    throw new NotFoundError("Колонка не найдена");
  }

  await db.delete(boardColumns).where(eq(boardColumns.id, columnId));

  await publishBoardUpdate(serverId, {
    boardId,
    action: "COLUMN_DELETED",
    payload: { id: columnId },
  });
}
