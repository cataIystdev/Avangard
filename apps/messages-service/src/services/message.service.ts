/**
 * Бизнес-логика Messages Service
 *
 * Содержит функции для работы с сообщениями:
 * сохранение в ScyllaDB и получение истории с пагинацией.
 *
 * При сохранении нового сообщения публикует событие
 * MESSAGE_CREATE в Redis Pub/Sub для real-time доставки.
 *
 * @module services/message
 */

import cassandra from "cassandra-driver";
import { scyllaKeyspaceClient } from "../lib/scylla";
import { publishChannelEvent } from "../lib/redis";
import { MessageSaveError, MessageLoadError } from "../errors";
import type { IMessage } from "@avangard/types";
import { ServerEventType } from "@avangard/types";

/**
 * CQL-запрос вставки нового сообщения.
 *
 * Использует now() для генерации timeuuid и toTimestamp(now()) для created_at.
 * timeuuid обеспечивает уникальность и временную сортировку.
 */
const INSERT_MESSAGE_CQL = `
  INSERT INTO messages (channel_id, id, user_id, content, attachment_url, created_at)
  VALUES (?, now(), ?, ?, ?, toTimestamp(now()))
`;

/**
 * CQL-запрос получения последних сообщений канала.
 *
 * Clustering Order DESC по id обеспечивает возврат новейших сообщений первыми.
 * LIMIT ограничивает количество возвращаемых строк.
 */
const SELECT_MESSAGES_CQL = `
  SELECT id, channel_id, user_id, content, attachment_url, created_at
  FROM messages
  WHERE channel_id = ?
  LIMIT ?
`;

/**
 * CQL-запрос получения сообщений с cursor-пагинацией.
 *
 * Фильтрация `id < ?` загружает сообщения, отправленные до указанного id.
 * Используется для бесконечной прокрутки истории.
 */
const SELECT_MESSAGES_BEFORE_CQL = `
  SELECT id, channel_id, user_id, content, attachment_url, created_at
  FROM messages
  WHERE channel_id = ? AND id < ?
  LIMIT ?
`;

/**
 * CQL-запрос получения последнего вставленного сообщения.
 *
 * Используется после INSERT для получения сгенерированного timeuuid и timestamp.
 */
const SELECT_LATEST_MESSAGE_CQL = `
  SELECT id, channel_id, user_id, content, attachment_url, created_at
  FROM messages
  WHERE channel_id = ?
  LIMIT 1
`;

/**
 * Преобразует строку ScyllaDB в объект IMessage.
 *
 * @param row - Строка результата CQL-запроса
 * @returns Типизированный объект сообщения
 */
function rowToMessage(row: cassandra.types.Row): IMessage {
  return {
    id: row.id.toString(),
    channelId: row.channel_id.toString(),
    userId: row.user_id.toString(),
    content: row.content,
    attachmentUrl: row.attachment_url ?? null,
    createdAt: row.created_at.toISOString(),
  };
}

/**
 * Сохраняет новое сообщение в ScyllaDB.
 *
 * Алгоритм:
 * 1. INSERT сообщения с автогенерацией timeuuid и timestamp
 * 2. SELECT последнего вставленного сообщения для получения id и created_at
 * 3. Публикация события MESSAGE_CREATE в Redis Pub/Sub
 *
 * @param channelId - Идентификатор канала (UUID)
 * @param userId - Идентификатор отправителя (UUID)
 * @param content - Текстовое содержимое сообщения
 * @returns Сохранённое сообщение с присвоенным id и timestamp
 * @throws MessageSaveError -- при ошибке записи в ScyllaDB
 */
export async function saveMessage(
  channelId: string,
  userId: string,
  content: string,
  attachmentUrl?: string
): Promise<IMessage> {
  try {
    /** Шаг 1: Вставка сообщения */
    await scyllaKeyspaceClient.execute(
      INSERT_MESSAGE_CQL,
      [
        cassandra.types.Uuid.fromString(channelId),
        cassandra.types.Uuid.fromString(userId),
        content,
        attachmentUrl ?? null,
      ],
      { prepare: true }
    );

    /** Шаг 2: Получение сохранённого сообщения (с id и created_at) */
    const result = await scyllaKeyspaceClient.execute(
      SELECT_LATEST_MESSAGE_CQL,
      [cassandra.types.Uuid.fromString(channelId)],
      { prepare: true }
    );

    const row = result.rows[0];
    if (!row) {
      throw new MessageSaveError("Сообщение не найдено после вставки");
    }

    const message = rowToMessage(row);

    /** Шаг 3: Публикация в Redis Pub/Sub */
    await publishChannelEvent(channelId, {
      type: ServerEventType.MESSAGE_CREATE,
      data: message,
    });

    return message;
  } catch (error) {
    if (error instanceof MessageSaveError) {
      throw error;
    }
    console.error("Ошибка сохранения сообщения:", error);
    throw new MessageSaveError();
  }
}

/**
 * Получает историю сообщений канала с пагинацией.
 *
 * Поддерживает cursor-пагинацию через параметр `before`:
 * - Без `before` -- возвращает последние `limit` сообщений
 * - С `before` -- возвращает `limit` сообщений до указанного id
 *
 * Сообщения возвращаются в обратном хронологическом порядке (новейшие первыми).
 *
 * @param channelId - Идентификатор канала (UUID)
 * @param limit - Максимальное количество сообщений (1-100, по умолчанию 50)
 * @param before - Идентификатор сообщения для cursor-пагинации (необязательный)
 * @returns Массив сообщений
 * @throws MessageLoadError -- при ошибке чтения из ScyllaDB
 */
export async function getMessages(
  channelId: string,
  limit: number = 50,
  before?: string
): Promise<IMessage[]> {
  try {
    const effectiveLimit = Math.min(Math.max(limit, 1), 100);

    let result: cassandra.types.ResultSet;

    if (before) {
      /** Запрос с cursor-пагинацией */
      result = await scyllaKeyspaceClient.execute(
        SELECT_MESSAGES_BEFORE_CQL,
        [
          cassandra.types.Uuid.fromString(channelId),
          cassandra.types.TimeUuid.fromString(before),
          effectiveLimit,
        ],
        { prepare: true }
      );
    } else {
      /** Запрос последних сообщений */
      result = await scyllaKeyspaceClient.execute(
        SELECT_MESSAGES_CQL,
        [cassandra.types.Uuid.fromString(channelId), effectiveLimit],
        { prepare: true }
      );
    }

    return result.rows.map(rowToMessage);
  } catch (error) {
    console.error("Ошибка загрузки сообщений:", error);
    throw new MessageLoadError();
  }
}
