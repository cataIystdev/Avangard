/**
 * Типы сообщений
 *
 * Интерфейсы для работы с сообщениями чата.
 * Соответствуют структуре IMessage из @avangard/types,
 * адаптированы для фронтенда с опциональным объектом пользователя.
 *
 * @module types/message
 */

/**
 * Сообщение чата.
 *
 * Соответствует ScyllaDB-записи: timeuuid id, cursor-пагинация через before.
 * Сообщения возвращаются в обратном хронологическом порядке (DESC по id).
 */
export interface Message {
  /** Уникальный идентификатор сообщения (timeuuid из ScyllaDB) */
  id: string;
  /** Идентификатор канала */
  channelId: string;
  /** Идентификатор автора */
  userId: string;
  /** Текстовое содержимое сообщения (1-4000 символов) */
  content: string;
  /** URL вложения (изображение, файл) или null */
  attachmentUrl: string | null;
  /** Временная метка создания (ISO 8601) */
  createdAt: string;
}

/**
 * Тело запроса на отправку сообщения.
 */
export interface SendMessageBody {
  /** Текстовое содержимое сообщения */
  content: string;
  /** URL вложения (необязательный) */
  attachmentUrl?: string;
}
