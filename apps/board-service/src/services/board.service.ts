/**
 * Бизнес-логика управления Kanban-досками
 *
 * CRUD-операции для таблицы `boards`:
 * создание, получение списка, получение деталей, удаление.
 *
 * При создании и удалении доски публикуется событие
 * BOARD_UPDATE в Redis для real-time обновления клиентов.
 *
 * @module services/board
 */

import {
  db,
  boards,
  boardColumns,
  cards,
  eq,
  asc,
} from "@avangard/db";
import { publishBoardUpdate } from "../lib/redis";
import { NotFoundError } from "../errors";
import type {
  IBoard,
  IBoardWithDetails,
  IBoardColumnWithCards,
} from "@avangard/types";

/**
 * Создаёт новую Kanban-доску на сервере.
 *
 * @param serverId - Идентификатор сервера
 * @param name - Название доски
 * @returns Созданная доска
 */
export async function createBoard(
  serverId: string,
  name: string
): Promise<IBoard> {
  const [board] = await db
    .insert(boards)
    .values({ serverId, name })
    .returning();

  const result: IBoard = {
    id: board.id,
    serverId: board.serverId,
    name: board.name,
    createdAt: board.createdAt.toISOString(),
  };

  await publishBoardUpdate(serverId, {
    boardId: board.id,
    action: "BOARD_CREATED",
    payload: result,
  });

  return result;
}

/**
 * Получает список досок сервера.
 *
 * @param serverId - Идентификатор сервера
 * @returns Массив досок
 */
export async function getServerBoards(serverId: string): Promise<IBoard[]> {
  const rows = await db
    .select()
    .from(boards)
    .where(eq(boards.serverId, serverId))
    .orderBy(asc(boards.createdAt));

  return rows.map((row) => ({
    id: row.id,
    serverId: row.serverId,
    name: row.name,
    createdAt: row.createdAt.toISOString(),
  }));
}

/**
 * Получает доску с полной структурой (колонки + карточки).
 *
 * @param boardId - Идентификатор доски
 * @returns Доска с вложенными колонками и карточками
 * @throws NotFoundError -- если доска не существует
 */
export async function getBoardDetails(
  boardId: string
): Promise<IBoardWithDetails> {
  const [board] = await db
    .select()
    .from(boards)
    .where(eq(boards.id, boardId))
    .limit(1);

  if (!board) {
    throw new NotFoundError("Доска не найдена");
  }

  /** Получение колонок доски */
  const cols = await db
    .select()
    .from(boardColumns)
    .where(eq(boardColumns.boardId, boardId))
    .orderBy(asc(boardColumns.position));

  /** Получение карточек для всех колонок */
  const columnIds = cols.map((c) => c.id);
  let allCards: (typeof cards.$inferSelect)[] = [];

  if (columnIds.length > 0) {
    const { inArray } = await import("@avangard/db");
    allCards = await db
      .select()
      .from(cards)
      .where(inArray(cards.columnId, columnIds))
      .orderBy(asc(cards.position));
  }

  /** Группировка карточек по колонкам */
  const cardsByColumn = new Map<string, typeof allCards>();
  for (const card of allCards) {
    const existing = cardsByColumn.get(card.columnId) || [];
    existing.push(card);
    cardsByColumn.set(card.columnId, existing);
  }

  const columns: IBoardColumnWithCards[] = cols.map((col) => ({
    id: col.id,
    boardId: col.boardId,
    name: col.name,
    position: col.position,
    cards: (cardsByColumn.get(col.id) || []).map((card) => ({
      id: card.id,
      columnId: card.columnId,
      title: card.title,
      description: card.description,
      position: card.position,
      assigneeId: card.assigneeId,
      createdAt: card.createdAt.toISOString(),
    })),
  }));

  return {
    id: board.id,
    serverId: board.serverId,
    name: board.name,
    createdAt: board.createdAt.toISOString(),
    columns,
  };
}

/**
 * Удаляет доску и все связанные колонки/карточки (каскадно).
 *
 * @param boardId - Идентификатор доски
 * @throws NotFoundError -- если доска не существует
 */
export async function deleteBoard(boardId: string): Promise<void> {
  const [board] = await db
    .select()
    .from(boards)
    .where(eq(boards.id, boardId))
    .limit(1);

  if (!board) {
    throw new NotFoundError("Доска не найдена");
  }

  await db.delete(boards).where(eq(boards.id, boardId));

  await publishBoardUpdate(board.serverId, {
    boardId,
    action: "BOARD_DELETED",
    payload: { id: boardId },
  });
}

/**
 * Получает serverId доски по её идентификатору.
 *
 * @param boardId - Идентификатор доски
 * @returns serverId или null
 */
export async function getBoardServerId(
  boardId: string
): Promise<string | null> {
  const [board] = await db
    .select({ serverId: boards.serverId })
    .from(boards)
    .where(eq(boards.id, boardId))
    .limit(1);

  return board?.serverId ?? null;
}
