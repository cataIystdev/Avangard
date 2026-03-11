/**
 * API клиент для Messages Service
 *
 * Функции для работы с REST API сообщений.
 * Все запросы проксируются через API Gateway: /api/v1/messages/*.
 * Авторизация через JWT (добавляется Axios-интерсептором).
 *
 * @module api/messages
 */

import api from "./axios";
import type { Message } from "@/types";

/**
 * Параметры запроса истории сообщений.
 */
interface FetchMessagesParams {
  /** Идентификатор канала */
  channelId: string;
  /** Cursor-пагинация: ID сообщения, до которого загружать (необязательный) */
  before?: string;
  /** Максимальное количество сообщений (по умолчанию 50) */
  limit?: number;
}

/**
 * Загружает историю сообщений канала.
 *
 * Сообщения возвращаются в обратном хронологическом порядке (новейшие первыми).
 * Cursor-пагинация реализована через параметр `before` (timeuuid).
 *
 * @param params - Параметры запроса (channelId, before?, limit?)
 * @returns Массив сообщений
 */
export async function fetchMessages(
  params: FetchMessagesParams
): Promise<Message[]> {
  const { channelId, before, limit = 50 } = params;

  const queryParams = new URLSearchParams();
  queryParams.set("limit", String(limit));
  if (before) {
    queryParams.set("before", before);
  }

  const response = await api.get<{ success: boolean; data: Message[] }>(
    `/messages/channels/${channelId}/messages?${queryParams.toString()}`
  );

  return response.data.data;
}

/**
 * Отправляет новое сообщение в канал.
 *
 * Сообщение сохраняется в ScyllaDB и рассылается подписчикам
 * через Redis Pub/Sub -> WebSocket.
 *
 * @param channelId - Идентификатор канала
 * @param content - Текстовое содержимое сообщения (1-4000 символов)
 * @param attachmentUrl - URL вложения (необязательный)
 * @returns Созданное сообщение
 */
export async function sendMessageApi(
  channelId: string,
  content: string,
  attachmentUrl?: string
): Promise<Message> {
  const body: Record<string, string> = { content };
  if (attachmentUrl) {
    body.attachmentUrl = attachmentUrl;
  }

  const response = await api.post<{ success: boolean; data: Message }>(
    `/messages/channels/${channelId}/messages`,
    body
  );

  return response.data.data;
}
