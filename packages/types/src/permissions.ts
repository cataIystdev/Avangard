/**
 * Битовые маски прав доступа (Permissions)
 *
 * Определяет систему прав доступа на основе побитовых операций.
 * Каждое право представлено отдельным битом в 64-битном целом числе (bigint).
 *
 * Использование побитового сдвига позволяет:
 * - Эффективно комбинировать права через OR (|)
 * - Проверять наличие права через AND (&)
 * - Хранить все права пользователя в одном числе
 *
 * Пример использования:
 * ```typescript
 * import { Permissions, DEFAULT_EVERYONE_PERMISSIONS, hasPermission } from "@avangard/types";
 *
 * // Проверка наличия права
 * const canSend = hasPermission(userMask, Permissions.SEND_MESSAGES);
 *
 * // Комбинирование прав
 * const modPerms = Permissions.KICK_MEMBERS | Permissions.BAN_MEMBERS;
 * ```
 *
 * @module types/permissions
 */

/**
 * Перечисление всех доступных прав в системе RBAC.
 *
 * Биты сгруппированы по функциональным блокам:
 * - 0-5: Административные (invite, kick, ban, admin, manage)
 * - 10-15: Текстовые каналы (view, send, embed, attach)
 * - 20-21: Голосовые каналы (connect, speak)
 * - 28: Управление ролями
 */
export const Permissions = {
  /** Создание приглашений на сервер */
  CREATE_INSTANT_INVITE: 1n << 0n,

  /** Кик участников с сервера */
  KICK_MEMBERS: 1n << 1n,

  /** Бан участников на сервере */
  BAN_MEMBERS: 1n << 2n,

  /** Полный доступ ко всем функциям. Обходит все проверки прав */
  ADMINISTRATOR: 1n << 3n,

  /** Создание, редактирование и удаление каналов */
  MANAGE_CHANNELS: 1n << 4n,

  /** Управление настройками сервера */
  MANAGE_GUILD: 1n << 5n,

  /** Создание, редактирование и удаление категорий + управление их оверрайтами */
  MANAGE_CATEGORIES: 1n << 6n,

  /** Просмотр канала и его содержимого */
  VIEW_CHANNEL: 1n << 10n,

  /** Отправка сообщений в текстовые каналы */
  SEND_MESSAGES: 1n << 11n,

  /** Встраивание ссылок с превью */
  EMBED_LINKS: 1n << 14n,

  /** Прикрепление файлов к сообщениям */
  ATTACH_FILES: 1n << 15n,

  /** Подключение к голосовым каналам */
  CONNECT: 1n << 20n,

  /** Разговор в голосовых каналах */
  SPEAK: 1n << 21n,

  /** Создание, редактирование и удаление ролей */
  MANAGE_ROLES: 1n << 28n,
} as const;

/**
 * Тип отдельного права доступа.
 * Представляет значение одного бита из объекта Permissions.
 */
export type Permission = (typeof Permissions)[keyof typeof Permissions];

/**
 * Маска полного доступа.
 * Объединяет все доступные биты прав через OR.
 * Используется для владельцев серверов и ролей с ADMINISTRATOR.
 */
export const ALL_PERMISSIONS: bigint = Object.values(Permissions).reduce(
  (acc, perm) => acc | perm,
  0n
);

/**
 * Набор прав по умолчанию для роли @everyone.
 *
 * Включает базовые права, необходимые для комфортного использования:
 * - Просмотр каналов
 * - Отправка сообщений
 * - Встраивание ссылок и прикрепление файлов
 * - Подключение и разговор в голосовых каналах
 * - Создание приглашений
 */
export const DEFAULT_EVERYONE_PERMISSIONS: bigint =
  Permissions.VIEW_CHANNEL |
  Permissions.SEND_MESSAGES |
  Permissions.EMBED_LINKS |
  Permissions.ATTACH_FILES |
  Permissions.CONNECT |
  Permissions.SPEAK |
  Permissions.CREATE_INSTANT_INVITE;

/**
 * Маска допустимых битов для overwrites текстового канала.
 * Серверные права (ADMINISTRATOR, MANAGE_GUILD и т.д.) запрещены.
 */
export const TEXT_CHANNEL_OVERWRITE_MASK: bigint =
  Permissions.VIEW_CHANNEL |
  Permissions.SEND_MESSAGES |
  Permissions.EMBED_LINKS |
  Permissions.ATTACH_FILES;

/**
 * Маска допустимых битов для overwrites голосового канала.
 */
export const VOICE_CHANNEL_OVERWRITE_MASK: bigint =
  Permissions.VIEW_CHANNEL |
  Permissions.CONNECT |
  Permissions.SPEAK;

/**
 * Тип субъекта переопределения прав (overwrite).
 *
 * - ROLE: переопределение применяется к роли
 * - MEMBER: переопределение применяется к конкретному пользователю
 */
export enum SubjectType {
  ROLE = "ROLE",
  MEMBER = "MEMBER",
}

/**
 * Публичные данные роли на сервере.
 */
export interface IRole {
  /** Уникальный идентификатор роли */
  id: string;
  /** Идентификатор сервера */
  serverId: string;
  /** Название роли */
  name: string;
  /** HEX-цвет роли для отображения */
  color: string;
  /** Позиция в иерархии (0 = самая низкая, @everyone) */
  position: number;
  /** Битовая маска прав (строковое представление bigint) */
  permissions: string;
  /** Отображать ли участников с этой ролью отдельно в списке */
  isHoisted: boolean;
}

/**
 * Переопределение прав для канала или категории.
 */
export interface IOverwrite {
  /** Уникальный идентификатор переопределения */
  id: string;
  /** Идентификатор целевого канала или категории */
  targetId: string;
  /** Идентификатор роли или пользователя, к которому применяется */
  subjectId: string;
  /** Тип субъекта: роль или конкретный участник */
  subjectType: SubjectType;
  /** Явно разрешенные биты прав (строковое представление bigint) */
  allow: string;
  /** Явно запрещенные биты прав (строковое представление bigint) */
  deny: string;
}

/**
 * Тело запроса на создание роли.
 */
export interface CreateRoleBody {
  /** Название роли (1-100 символов) */
  name: string;
  /** HEX-цвет роли */
  color?: string;
  /** Битовая маска прав (строковое представление bigint) */
  permissions?: string;
  /** Отображать ли участников отдельно */
  isHoisted?: boolean;
}

/**
 * Тело запроса на обновление роли.
 */
export interface UpdateRoleBody {
  /** Новое название роли */
  name?: string;
  /** Новый HEX-цвет */
  color?: string;
  /** Новая битовая маска прав */
  permissions?: string;
  /** Новая позиция в иерархии */
  position?: number;
  /** Отображать ли участников отдельно */
  isHoisted?: boolean;
}

/**
 * Тело запроса на создание/обновление переопределения прав.
 */
export interface UpsertOverwriteBody {
  /** Идентификатор роли или пользователя */
  subjectId: string;
  /** Тип субъекта: ROLE или MEMBER */
  subjectType: SubjectType;
  /** Разрешенные биты прав (строка bigint) */
  allow: string;
  /** Запрещенные биты прав (строка bigint) */
  deny: string;
}

/**
 * Проверка наличия конкретного бита прав в маске.
 *
 * @param mask - Итоговая маска прав пользователя
 * @param permission - Проверяемый бит права
 * @returns true, если все биты permission установлены в mask
 */
export function hasPermission(mask: bigint, permission: bigint): boolean {
  return (mask & permission) === permission;
}
