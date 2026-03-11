/**
 * Типы данных для сообщений
 *
 * Определяет интерфейсы и DTO для работы с сообщениями
 * в Messages Service. Сообщения хранятся в ScyllaDB
 * и доставляются через Redis Pub/Sub -> WebSocket.
 *
 * @module types/message
 */

/**
 * Интерфейс сообщения.
 *
 * Описывает структуру сообщения, хранимого в ScyllaDB.
 * Поле `id` -- timeuuid, обеспечивающий временную сортировку.
 */
export interface IMessage {
  /** Уникальный идентификатор сообщения (timeuuid из ScyllaDB) */
  id: string;

  /** Идентификатор канала, в котором отправлено сообщение */
  channelId: string;

  /** Идентификатор пользователя-отправителя */
  userId: string;

  /** Текстовое содержимое сообщения */
  content: string;

  /** URL вложения (изображение, файл) или null */
  attachmentUrl: string | null;

  /** Временная метка создания сообщения (ISO 8601) */
  createdAt: string;
}

/**
 * Тело запроса на отправку сообщения.
 *
 * Отправляется через POST /channels/:channelId/messages.
 */
export interface SendMessageBody {
  /** Текстовое содержимое сообщения (1-4000 символов) */
  content: string;
  /** URL вложения (необязательный) */
  attachmentUrl?: string;
}

/**
 * Параметры пагинации для получения истории сообщений.
 *
 * Пагинация реализована через cursor (before) -- идентификатор
 * последнего загруженного сообщения. ScyllaDB эффективно выполняет
 * запросы с фильтрацией по clustering key (id).
 */
export interface GetMessagesQuery {
  /** Максимальное количество сообщений (1-100, по умолчанию 50) */
  limit?: number;

  /** Идентификатор сообщения для cursor-пагинации (загрузить сообщения до этого id) */
  before?: string;
}
