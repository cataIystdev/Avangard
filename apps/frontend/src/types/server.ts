/**
 * Типы для сущностей Core Service (серверы, категории, каналы)
 *
 * Типы повторяют бэкенд-интерфейсы из пакета @avangard/types,
 * адаптированные для использования на фронтенде.
 *
 * @module types/server
 */

/** Допустимые типы каналов */
export type ChannelType = "TEXT" | "VOICE";

/** Допустимые роли участника сервера */
export type ServerRole = "OWNER" | "ADMIN" | "MEMBER";

/**
 * Публичные данные сервера.
 * Возвращается при запросе списка серверов пользователя.
 */
export interface Server {
  /** Уникальный идентификатор сервера */
  id: string;
  /** Название сервера */
  name: string;
  /** Идентификатор владельца */
  ownerId: string;
  /** URL иконки сервера (null если не установлена) */
  iconUrl: string | null;
  /** Дата создания */
  createdAt: string;
}

/**
 * Категория каналов внутри сервера.
 * Каналы группируются по категориям для удобной навигации.
 */
export interface Category {
  /** Уникальный идентификатор категории */
  id: string;
  /** Идентификатор сервера-владельца */
  serverId: string;
  /** Название категории */
  name: string;
  /** Позиция для сортировки (0 = первая) */
  position: number;
}

/**
 * Канал сервера (текстовый или голосовой).
 * Может быть привязан к категории или существовать без нее.
 */
export interface Channel {
  /** Уникальный идентификатор канала */
  id: string;
  /** Идентификатор сервера */
  serverId: string;
  /** Идентификатор категории (null если без категории) */
  categoryId: string | null;
  /** Название канала */
  name: string;
  /** Тип: TEXT (текстовый) или VOICE (голосовой) */
  type: ChannelType;
  /** Позиция для сортировки */
  position: number;
}

/**
 * Детальная информация о сервере.
 * Включает вложенные массивы категорий и каналов.
 * Возвращается при запросе GET /servers/:serverId.
 */
export interface ServerWithDetails extends Server {
  /** Категории сервера (отсортированы по position) */
  categories: Category[];
  /** Каналы сервера (отсортированы по position) */
  channels: Channel[];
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
  /** Название канала (1-100 символов) */
  name: string;
  /** Тип канала */
  type: ChannelType;
  /** Идентификатор категории (необязательный) */
  categoryId?: string;
}
