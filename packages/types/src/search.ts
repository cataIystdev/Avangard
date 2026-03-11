/**
 * Типы для сервиса Search (Phase 4)
 *
 * @module types/search
 */

/**
 * Query-параметры для поиска сообщений.
 */
export interface SearchMessagesQuery {
  /** Поисковый запрос */
  q: string;
  /** Максимальное количество результатов (пагинация) */
  limit?: number;
}

/**
 * Данные найденного сообщения (Hit из Elasticsearch).
 */
export interface SearchMessageHit {
  /** Уникальный идентификатор сообщения (TimeUUID) */
  id: string;
  /** Идентификатор канала */
  channelId: string;
  /** Идентификатор автора сообщения */
  userId: string;
  /** Текст сообщения */
  content: string;
  /** Массив фрагментов текста с HTML-подсветкой (<em>совпадение</em>) */
  highlights: string[];
  /** Дата создания сообщения */
  createdAt: string;
  /** URL вложения (null если нет) */
  attachmentUrl: string | null;
}

/**
 * Ответ сервиса на запрос поиска.
 */
export interface SearchResponse {
  /** Флаг успешности */
  success: boolean;
  /** Массив найденных сообщений */
  data: SearchMessageHit[];
  /** Общее количество найденных документов */
  totalCount: number;
}
