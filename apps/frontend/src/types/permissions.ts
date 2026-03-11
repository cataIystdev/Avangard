/**
 * Типы и константы системы прав доступа (RBAC)
 *
 * Зеркало бэкенд-констант из @avangard/types/permissions.
 * Все значения прав определены как bigint для побитовых операций.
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
  CREATE_INSTANT_INVITE: 1n << 0n,
  KICK_MEMBERS: 1n << 1n,
  BAN_MEMBERS: 1n << 2n,
  ADMINISTRATOR: 1n << 3n,
  MANAGE_CHANNELS: 1n << 4n,
  MANAGE_GUILD: 1n << 5n,
  MANAGE_CATEGORIES: 1n << 6n,
  VIEW_CHANNEL: 1n << 10n,
  SEND_MESSAGES: 1n << 11n,
  EMBED_LINKS: 1n << 14n,
  ATTACH_FILES: 1n << 15n,
  CONNECT: 1n << 20n,
  SPEAK: 1n << 21n,
  MANAGE_ROLES: 1n << 28n,
} as const;

/** Тип отдельного права доступа */
export type Permission = (typeof Permissions)[keyof typeof Permissions];

/** Маска полного доступа (все биты установлены) */
export const ALL_PERMISSIONS: bigint = Object.values(Permissions).reduce(
  (acc, perm) => acc | perm,
  0n
);

/** Права по умолчанию для роли @everyone */
export const DEFAULT_EVERYONE_PERMISSIONS: bigint =
  Permissions.VIEW_CHANNEL |
  Permissions.SEND_MESSAGES |
  Permissions.EMBED_LINKS |
  Permissions.ATTACH_FILES |
  Permissions.CONNECT |
  Permissions.SPEAK |
  Permissions.CREATE_INSTANT_INVITE;

/**
 * Группы прав для отображения в UI.
 *
 * Определяет порядок и группировку прав
 * в редакторе ролей и матрице переопределений.
 */
export type PermissionGroup = "general" | "text" | "voice";

/**
 * Метаданные одного права для отображения в интерфейсе.
 */
export interface PermissionMeta {
  /** Ключ из объекта Permissions */
  key: keyof typeof Permissions;
  /** Битовая маска */
  bit: bigint;
  /** Человекочитаемое название */
  label: string;
  /** Описание для подсказки */
  description: string;
  /** Группа для секционирования UI */
  group: PermissionGroup;
}

/**
 * Полный список прав с метаданными для UI.
 *
 * Порядок определяет порядок отображения в интерфейсе.
 * Группировка: Общие -> Текстовые каналы -> Голосовые каналы.
 */
export const PERMISSION_LIST: PermissionMeta[] = [
  {
    key: "ADMINISTRATOR",
    bit: Permissions.ADMINISTRATOR,
    label: "Администратор",
    description: "Полный доступ ко всем функциям. Обходит все проверки прав",
    group: "general",
  },
  {
    key: "MANAGE_GUILD",
    bit: Permissions.MANAGE_GUILD,
    label: "Управление сервером",
    description: "Изменение настроек сервера",
    group: "general",
  },
  {
    key: "MANAGE_CHANNELS",
    bit: Permissions.MANAGE_CHANNELS,
    label: "Управление каналами",
    description: "Создание, редактирование и удаление каналов",
    group: "general",
  },
  {
    key: "MANAGE_ROLES",
    bit: Permissions.MANAGE_ROLES,
    label: "Управление ролями",
    description: "Создание, редактирование и удаление ролей ниже своей",
    group: "general",
  },
  {
    key: "MANAGE_CATEGORIES",
    bit: Permissions.MANAGE_CATEGORIES,
    label: "Управление категориями",
    description: "Создание, редактирование и удаление категорий, управление их правами",
    group: "general",
  },
  {
    key: "CREATE_INSTANT_INVITE",
    bit: Permissions.CREATE_INSTANT_INVITE,
    label: "Создание приглашений",
    description: "Создание invite-ссылок для приглашения других пользователей",
    group: "general",
  },
  {
    key: "KICK_MEMBERS",
    bit: Permissions.KICK_MEMBERS,
    label: "Кик участников",
    description: "Удаление участников с сервера",
    group: "general",
  },
  {
    key: "BAN_MEMBERS",
    bit: Permissions.BAN_MEMBERS,
    label: "Бан участников",
    description: "Блокировка участников с невозможностью повторного входа",
    group: "general",
  },
  {
    key: "VIEW_CHANNEL",
    bit: Permissions.VIEW_CHANNEL,
    label: "Просмотр каналов",
    description: "Просмотр каналов и их содержимого",
    group: "text",
  },
  {
    key: "SEND_MESSAGES",
    bit: Permissions.SEND_MESSAGES,
    label: "Отправка сообщений",
    description: "Отправка сообщений в текстовые каналы",
    group: "text",
  },
  {
    key: "EMBED_LINKS",
    bit: Permissions.EMBED_LINKS,
    label: "Встраивание ссылок",
    description: "Ссылки в сообщениях будут отображаться с превью",
    group: "text",
  },
  {
    key: "ATTACH_FILES",
    bit: Permissions.ATTACH_FILES,
    label: "Прикрепление файлов",
    description: "Прикрепление файлов и изображений к сообщениям",
    group: "text",
  },
  {
    key: "CONNECT",
    bit: Permissions.CONNECT,
    label: "Подключение",
    description: "Подключение к голосовым каналам",
    group: "voice",
  },
  {
    key: "SPEAK",
    bit: Permissions.SPEAK,
    label: "Разговор",
    description: "Разговор в голосовых каналах",
    group: "voice",
  },
];

/**
 * Названия групп прав для секционных заголовков.
 */
export const PERMISSION_GROUP_LABELS: Record<PermissionGroup, string> = {
  general: "Общие права",
  text: "Текстовые каналы",
  voice: "Голосовые каналы",
};

/** Тип субъекта переопределения прав */
export type SubjectType = "ROLE" | "MEMBER";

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
  /** Идентификатор роли или пользователя */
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
  name: string;
  color?: string;
  permissions?: string;
  isHoisted?: boolean;
}

/**
 * Тело запроса на обновление роли.
 */
export interface UpdateRoleBody {
  name?: string;
  color?: string;
  permissions?: string;
  position?: number;
  isHoisted?: boolean;
}

/**
 * Тело запроса на создание/обновление переопределения прав.
 */
export interface UpsertOverwriteBody {
  subjectId: string;
  subjectType: SubjectType;
  allow: string;
  deny: string;
}

/**
 * 3 состояния переключателя прав в overwrites.
 *
 * - DENY: бит установлен в deny, снят в allow
 * - DEFAULT: бит не установлен ни в allow, ни в deny
 * - ALLOW: бит установлен в allow, снят в deny
 */
export type TriState = "DENY" | "DEFAULT" | "ALLOW";
