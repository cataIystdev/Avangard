/**
 * Типы, интерфейсы и DTO для сущностей Core Service
 *
 * Определяет структуры данных для серверов, категорий, каналов
 * и связанных операций (создание, получение).
 *
 * @module types/server
 */

/**
 * Допустимые роли участника сервера.
 */
export enum ServerRole {
  OWNER = "OWNER",
  ADMIN = "ADMIN",
  MEMBER = "MEMBER",
}

/**
 * Допустимые типы каналов.
 */
export enum ChannelType {
  TEXT = "TEXT",
  VOICE = "VOICE",
}

/**
 * Публичные данные сервера (без чувствительной информации).
 */
export interface IServer {
  /** Уникальный идентификатор сервера */
  id: string;
  /** Название сервера */
  name: string;
  /** Идентификатор владельца */
  ownerId: string;
  /** Ссылка на иконку сервера */
  iconUrl: string | null;
  /** Дата создания сервера */
  createdAt: Date;
}

/**
 * Публичные данные категории каналов.
 */
export interface ICategory {
  /** Уникальный идентификатор категории */
  id: string;
  /** Идентификатор сервера */
  serverId: string;
  /** Название категории */
  name: string;
  /** Порядковый номер для сортировки */
  position: number;
}

/**
 * Публичные данные канала.
 */
export interface IChannel {
  /** Уникальный идентификатор канала */
  id: string;
  /** Идентификатор сервера */
  serverId: string;
  /** Идентификатор категории (null если канал без категории) */
  categoryId: string | null;
  /** Название канала */
  name: string;
  /** Тип канала (TEXT или VOICE) */
  type: ChannelType;
  /** Порядковый номер для сортировки */
  position: number;
}

/**
 * Участник сервера с данными о роли.
 */
export interface IServerMember {
  /** Идентификатор пользователя */
  userId: string;
  /** Идентификатор сервера */
  serverId: string;
  /** Роль участника */
  role: ServerRole;
  /** Дата вступления */
  joinedAt: Date;
}

/**
 * Детальная информация о сервере с вложенными сущностями.
 * Используется при запросе GET /servers/:id.
 */
export interface IServerWithDetails extends IServer {
  /** Список категорий сервера (отсортированы по position) */
  categories: ICategory[];
  /** Список каналов сервера (отсортированы по position) */
  channels: IChannel[];
}

/**
 * Тело запроса на создание сервера.
 */
export interface CreateServerBody {
  /** Название нового сервера (1-100 символов) */
  name: string;
}

/**
 * Тело запроса на создание канала.
 */
export interface CreateChannelBody {
  /** Название нового канала (1-100 символов) */
  name: string;
  /** Тип канала: TEXT или VOICE */
  type: ChannelType;
  /** Идентификатор категории (необязательный) */
  categoryId?: string;
}
