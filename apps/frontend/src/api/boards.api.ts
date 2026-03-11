/**
 * API-клиент для работы с Kanban-досками
 *
 * Предоставляет функции для CRUD-операций над досками,
 * колонками и карточками через board-service.
 *
 * Все запросы проксируются через API Gateway:
 * /api/v1/boards/* -> board-service:3008
 *
 * @module api/boards
 */

import api from "./axios";
import type {
  IBoard,
  IBoardWithDetails,
  IBoardColumn,
  ICard,
} from "@/types/board";

/** Стандартный формат ответа от board-service */
interface BoardApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * Получение списка досок сервера.
 *
 * @param serverId - Идентификатор сервера
 * @returns Массив досок
 */
export async function fetchBoards(serverId: string): Promise<IBoard[]> {
  const { data } = await api.get<BoardApiResponse<IBoard[]>>("/boards", {
    params: { serverId },
  });
  return data.data;
}

/**
 * Получение полной структуры доски (колонки + карточки).
 *
 * @param boardId - Идентификатор доски
 * @returns Доска с колонками и карточками
 */
export async function fetchBoard(boardId: string): Promise<IBoardWithDetails> {
  const { data } = await api.get<BoardApiResponse<IBoardWithDetails>>(
    `/boards/${boardId}`
  );
  return data.data;
}

/**
 * Создание новой доски на сервере.
 *
 * @param serverId - Идентификатор сервера
 * @param name - Название доски
 * @returns Созданная доска
 */
export async function createBoard(
  serverId: string,
  name: string
): Promise<IBoard> {
  const { data } = await api.post<BoardApiResponse<IBoard>>("/boards", {
    serverId,
    name,
  });
  return data.data;
}

/**
 * Удаление доски.
 *
 * @param boardId - Идентификатор доски
 */
export async function deleteBoard(boardId: string): Promise<void> {
  await api.delete(`/boards/${boardId}`);
}

/**
 * Создание колонки в доске.
 *
 * @param boardId - Идентификатор доски
 * @param name - Название колонки
 * @param position - Порядковый номер (необязательный)
 * @returns Созданная колонка
 */
export async function createColumn(
  boardId: string,
  name: string,
  position?: number
): Promise<IBoardColumn> {
  const { data } = await api.post<BoardApiResponse<IBoardColumn>>(
    `/boards/${boardId}/columns`,
    { name, position }
  );
  return data.data;
}

/**
 * Обновление колонки.
 *
 * @param boardId - Идентификатор доски
 * @param columnId - Идентификатор колонки
 * @param updates - Поля для обновления
 * @returns Обновленная колонка
 */
export async function updateColumn(
  boardId: string,
  columnId: string,
  updates: { name?: string; position?: number }
): Promise<IBoardColumn> {
  const { data } = await api.patch<BoardApiResponse<IBoardColumn>>(
    `/boards/${boardId}/columns/${columnId}`,
    updates
  );
  return data.data;
}

/**
 * Удаление колонки.
 *
 * @param boardId - Идентификатор доски
 * @param columnId - Идентификатор колонки
 */
export async function deleteColumn(
  boardId: string,
  columnId: string
): Promise<void> {
  await api.delete(`/boards/${boardId}/columns/${columnId}`);
}

/**
 * Создание карточки в колонке.
 *
 * @param boardId - Идентификатор доски
 * @param columnId - Идентификатор колонки
 * @param title - Заголовок карточки
 * @param description - Описание (необязательное)
 * @param assigneeId - Исполнитель (необязательный)
 * @returns Созданная карточка
 */
export async function createCard(
  boardId: string,
  columnId: string,
  title: string,
  description?: string,
  assigneeId?: string
): Promise<ICard> {
  const { data } = await api.post<BoardApiResponse<ICard>>(
    `/boards/${boardId}/cards`,
    { columnId, title, description, assigneeId }
  );
  return data.data;
}

/**
 * Обновление карточки.
 *
 * @param boardId - Идентификатор доски
 * @param cardId - Идентификатор карточки
 * @param updates - Поля для обновления
 * @returns Обновленная карточка
 */
export async function updateCard(
  boardId: string,
  cardId: string,
  updates: { title?: string; description?: string | null; assigneeId?: string | null }
): Promise<ICard> {
  const { data } = await api.patch<BoardApiResponse<ICard>>(
    `/boards/${boardId}/cards/${cardId}`,
    updates
  );
  return data.data;
}

/**
 * Перемещение карточки (drag-and-drop).
 *
 * @param boardId - Идентификатор доски
 * @param cardId - Идентификатор карточки
 * @param newColumnId - Целевая колонка
 * @param newPosition - Новая позиция
 * @returns Обновленная карточка
 */
export async function moveCard(
  boardId: string,
  cardId: string,
  newColumnId: string,
  newPosition: number
): Promise<ICard> {
  const { data } = await api.post<BoardApiResponse<ICard>>(
    `/boards/${boardId}/cards/${cardId}/move`,
    { newColumnId, newPosition }
  );
  return data.data;
}

/**
 * Удаление карточки.
 *
 * @param boardId - Идентификатор доски
 * @param cardId - Идентификатор карточки
 */
export async function deleteCard(
  boardId: string,
  cardId: string
): Promise<void> {
  await api.delete(`/boards/${boardId}/cards/${cardId}`);
}
