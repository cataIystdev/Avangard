/**
 * API клиент для Search Service
 *
 * Функции для полнотекстового поиска сообщений через Elasticsearch.
 * Маршруты проксируются: /api/v1/search/* -> search-service
 *
 * @module api/search
 */

import api from "./axios";

/** Результат поиска -- одно совпадение */
export interface SearchHit {
  /** Идентификатор сообщения */
  id: string;
  /** Идентификатор канала */
  channelId: string;
  /** Идентификатор автора */
  userId: string;
  /** Текст сообщения */
  content: string;
  /** Дата создания (ISO 8601) */
  createdAt: string;
  /** Подсвеченные фрагменты текста (HTML) от Elasticsearch */
  highlights?: string[];
  /** URL вложения (null если нет) */
  attachmentUrl?: string | null;
}

/** Ответ поиска сообщений */
export interface SearchResponse {
  /** Флаг успеха */
  success: boolean;
  /** Массив совпадений */
  data: SearchHit[];
  /** Общее количество найденных результатов */
  totalCount: number;
}

/**
 * Поиск сообщений в канале.
 *
 * Выполняет полнотекстовый поиск через Elasticsearch.
 * Возвращает совпадения с подсветкой (highlights).
 *
 * @param channelId - Идентификатор канала
 * @param query - Поисковый запрос
 * @param limit - Максимальное количество результатов (по умолчанию 20)
 * @returns Результаты поиска с подсветкой
 */
export async function searchMessages(
  channelId: string,
  query: string,
  limit: number = 20
): Promise<SearchResponse> {
  const { data } = await api.get<SearchResponse>(
    `/search/channels/${channelId}`,
    {
      params: { q: query, limit: String(limit) },
    }
  );
  return data;
}
