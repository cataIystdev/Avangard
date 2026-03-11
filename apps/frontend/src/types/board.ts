/**
 * Типы данных для Kanban-досок (frontend)
 *
 * Повторяет серверные интерфейсы из @avangard/types
 * для использования на клиенте без прямой зависимости.
 *
 * @module types/board
 */

/** Интерфейс доски (Kanban Board) */
export interface IBoard {
  /** Уникальный идентификатор доски */
  id: string;
  /** Идентификатор сервера */
  serverId: string;
  /** Название доски */
  name: string;
  /** Дата создания (ISO 8601) */
  createdAt: string;
}

/** Интерфейс колонки доски */
export interface IBoardColumn {
  /** Уникальный идентификатор колонки */
  id: string;
  /** Идентификатор доски */
  boardId: string;
  /** Название колонки */
  name: string;
  /** Порядковый номер для сортировки */
  position: number;
}

/** Интерфейс карточки Kanban */
export interface ICard {
  /** Уникальный идентификатор карточки */
  id: string;
  /** Идентификатор колонки */
  columnId: string;
  /** Заголовок карточки */
  title: string;
  /** Описание задачи (может быть null) */
  description: string | null;
  /** Порядковый номер внутри колонки */
  position: number;
  /** Идентификатор назначенного пользователя (может быть null) */
  assigneeId: string | null;
  /** Дата создания (ISO 8601) */
  createdAt: string;
}

/** Колонка с вложенными карточками */
export interface IBoardColumnWithCards extends IBoardColumn {
  /** Карточки внутри колонки, упорядоченные по позиции */
  cards: ICard[];
}

/** Доска с полной структурой (колонки + карточки) */
export interface IBoardWithDetails extends IBoard {
  /** Колонки доски с карточками */
  columns: IBoardColumnWithCards[];
}

/** Допустимые действия для real-time событий */
export type BoardAction =
  | "BOARD_CREATED"
  | "BOARD_DELETED"
  | "COLUMN_CREATED"
  | "COLUMN_UPDATED"
  | "COLUMN_DELETED"
  | "CARD_CREATED"
  | "CARD_UPDATED"
  | "CARD_DELETED"
  | "CARD_MOVED";

/** Данные события обновления доски */
export interface BoardUpdateEventData {
  /** Идентификатор доски */
  boardId: string;
  /** Тип действия */
  action: BoardAction;
  /** Данные изменения */
  payload: Record<string, unknown>;
}
