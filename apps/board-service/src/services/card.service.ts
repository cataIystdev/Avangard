/**
 * Бизнес-логика управления карточками Kanban-досок
 *
 * CRUD-операции и перемещение (drag-and-drop) карточек.
 * При перемещении обновляются позиции в исходной и целевой колонках.
 *
 * @module services/card
 */

import { db, cards, boardColumns, eq, asc, and, gt, gte, lt, sql } from "@avangard/db";
import { publishBoardUpdate } from "../lib/redis";
import { NotFoundError } from "../errors";
import type { ICard } from "@avangard/types";

/**
 * Преобразует запись карточки из БД в интерфейс ICard.
 */
function toCard(row: typeof cards.$inferSelect): ICard {
  return {
    id: row.id,
    columnId: row.columnId,
    title: row.title,
    description: row.description,
    position: row.position,
    assigneeId: row.assigneeId,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Создаёт новую карточку в колонке.
 *
 * @param columnId - Идентификатор колонки
 * @param serverId - Идентификатор сервера (для Redis)
 * @param boardId - Идентификатор доски (для Redis)
 * @param title - Заголовок карточки
 * @param description - Описание (необязательное)
 * @param assigneeId - Исполнитель (необязательный)
 * @returns Созданная карточка
 */
export async function createCard(
  columnId: string,
  serverId: string,
  boardId: string,
  title: string,
  description?: string,
  assigneeId?: string
): Promise<ICard> {
  /** Автоматическое определение позиции (в конец колонки) */
  const existing = await db
    .select({ position: cards.position })
    .from(cards)
    .where(eq(cards.columnId, columnId));

  const position = existing.length > 0
    ? Math.max(...existing.map((e) => e.position)) + 1
    : 0;

  const [card] = await db
    .insert(cards)
    .values({
      columnId,
      title,
      description: description || null,
      position,
      assigneeId: assigneeId || null,
    })
    .returning();

  const result = toCard(card);

  await publishBoardUpdate(serverId, {
    boardId,
    action: "CARD_CREATED",
    payload: result,
  });

  return result;
}

/**
 * Обновляет карточку (заголовок, описание, исполнитель).
 *
 * @param cardId - Идентификатор карточки
 * @param serverId - Идентификатор сервера (для Redis)
 * @param boardId - Идентификатор доски (для Redis)
 * @param updates - Поля для обновления
 * @returns Обновлённая карточка
 * @throws NotFoundError -- если карточка не существует
 */
export async function updateCard(
  cardId: string,
  serverId: string,
  boardId: string,
  updates: { title?: string; description?: string | null; assigneeId?: string | null }
): Promise<ICard> {
  const [card] = await db
    .update(cards)
    .set(updates)
    .where(eq(cards.id, cardId))
    .returning();

  if (!card) {
    throw new NotFoundError("Карточка не найдена");
  }

  const result = toCard(card);

  await publishBoardUpdate(serverId, {
    boardId,
    action: "CARD_UPDATED",
    payload: result,
  });

  return result;
}

/**
 * Удаляет карточку.
 *
 * @param cardId - Идентификатор карточки
 * @param serverId - Идентификатор сервера (для Redis)
 * @param boardId - Идентификатор доски (для Redis)
 * @throws NotFoundError -- если карточка не существует
 */
export async function deleteCard(
  cardId: string,
  serverId: string,
  boardId: string
): Promise<void> {
  const [card] = await db
    .select()
    .from(cards)
    .where(eq(cards.id, cardId))
    .limit(1);

  if (!card) {
    throw new NotFoundError("Карточка не найдена");
  }

  await db.delete(cards).where(eq(cards.id, cardId));

  await publishBoardUpdate(serverId, {
    boardId,
    action: "CARD_DELETED",
    payload: { id: cardId },
  });
}

/**
 * Перемещает карточку в другую колонку и/или на новую позицию.
 *
 * Алгоритм:
 * 1. Находит карточку
 * 2. Сдвигает позиции в целевой колонке вниз (>= newPosition)
 * 3. Обновляет колонку и позицию карточки
 * 4. Публикует событие CARD_MOVED
 *
 * @param cardId - Идентификатор карточки
 * @param serverId - Идентификатор сервера (для Redis)
 * @param boardId - Идентификатор доски (для Redis)
 * @param newColumnId - Идентификатор целевой колонки
 * @param newPosition - Новая позиция внутри целевой колонки
 * @returns Обновлённая карточка
 * @throws NotFoundError -- если карточка не существует
 */
export async function moveCard(
  cardId: string,
  serverId: string,
  boardId: string,
  newColumnId: string,
  newPosition: number
): Promise<ICard> {
  /** Шаг 1: Проверка существования карточки */
  const [existingCard] = await db
    .select()
    .from(cards)
    .where(eq(cards.id, cardId))
    .limit(1);

  if (!existingCard) {
    throw new NotFoundError("Карточка не найдена");
  }

  /** Шаг 2: Сдвиг позиций в целевой колонке */
  await db
    .update(cards)
    .set({ position: sql`${cards.position} + 1` })
    .where(
      and(
        eq(cards.columnId, newColumnId),
        gte(cards.position, newPosition)
      )
    );

  /** Шаг 3: Обновление карточки */
  const [movedCard] = await db
    .update(cards)
    .set({ columnId: newColumnId, position: newPosition })
    .where(eq(cards.id, cardId))
    .returning();

  const result = toCard(movedCard);

  /** Шаг 4: Публикация события */
  await publishBoardUpdate(serverId, {
    boardId,
    action: "CARD_MOVED",
    payload: {
      card: result,
      fromColumnId: existingCard.columnId,
      toColumnId: newColumnId,
      newPosition,
    },
  });

  return result;
}
