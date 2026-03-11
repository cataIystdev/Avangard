/**
 * Типы данных для Kanban-досок
 *
 * Содержит интерфейсы для досок, колонок и карточек,
 * DTO для создания/обновления/перемещения, а также
 * структуру данных для real-time событий обновления доски.
 *
 * @module types/board
 */

/**
 * Интерфейс доски (Kanban Board).
 */
export interface IBoard {
  /** Уникальный идентификатор доски */
  id: string;
  /** Идентификатор сервера, которому принадлежит доска */
  serverId: string;
  /** Название доски */
  name: string;
  /** Дата создания (ISO 8601) */
  createdAt: string;
}

/**
 * Интерфейс колонки доски.
 */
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

/**
 * Интерфейс карточки Kanban.
 */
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

/**
 * Колонка с вложенными карточками.
 * Используется при получении полной структуры доски.
 */
export interface IBoardColumnWithCards extends IBoardColumn {
  /** Карточки внутри колонки, упорядоченные по позиции */
  cards: ICard[];
}

/**
 * Доска с полной структурой (колонки + карточки).
 */
export interface IBoardWithDetails extends IBoard {
  /** Колонки доски с карточками, упорядоченные по позиции */
  columns: IBoardColumnWithCards[];
}

/**
 * Тело запроса на создание доски.
 */
export interface CreateBoardBody {
  /** Идентификатор сервера */
  serverId: string;
  /** Название доски */
  name: string;
}

/**
 * Тело запроса на создание колонки.
 */
export interface CreateColumnBody {
  /** Название колонки */
  name: string;
  /** Порядковый номер (необязательный, по умолчанию последний) */
  position?: number;
}

/**
 * Тело запроса на создание карточки.
 */
export interface CreateCardBody {
  /** Идентификатор колонки */
  columnId: string;
  /** Заголовок карточки */
  title: string;
  /** Описание задачи */
  description?: string;
  /** Идентификатор исполнителя */
  assigneeId?: string;
}

/**
 * Тело запроса на обновление карточки.
 */
export interface UpdateCardBody {
  /** Новый заголовок карточки */
  title?: string;
  /** Новое описание */
  description?: string | null;
  /** Новый исполнитель */
  assigneeId?: string | null;
}

/**
 * Тело запроса на перемещение карточки (drag-and-drop).
 */
export interface MoveCardBody {
  /** Идентификатор целевой колонки */
  newColumnId: string;
  /** Новая позиция внутри целевой колонки */
  newPosition: number;
}

/**
 * Допустимые действия над доской для real-time событий.
 */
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

/**
 * Данные события обновления доски.
 * Публикуется в Redis `server_events:<serverId>`.
 */
export interface BoardUpdateEventData {
  /** Идентификатор доски */
  boardId: string;
  /** Тип действия */
  action: BoardAction;
  /** Данные изменения (зависят от action) */
  payload: Record<string, unknown>;
}
