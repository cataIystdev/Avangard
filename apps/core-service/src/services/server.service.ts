/**
 * Бизнес-логика Core Service
 *
 * Содержит функции для работы с серверами, каналами и категориями:
 * создание серверов (с дефолтной структурой), получение списка
 * и деталей серверов, создание каналов.
 *
 * Все функции работают с базой данных через Drizzle ORM
 * из пакета @avangard/db.
 *
 * @module services/server
 */

import {
  db,
  servers,
  serverMembers,
  categories,
  channels,
  users,
  roles,
  memberRoles,
  eq,
  and,
  asc,
} from "@avangard/db";
import type {
  IServer,
  IServerWithDetails,
  ICategory,
  IChannel,
  ChannelType,
} from "@avangard/types";
import { DEFAULT_EVERYONE_PERMISSIONS, Permissions, hasPermission } from "@avangard/types";
import { computePermissions } from "../utils/permission-calculator";
import {
  ServerNotFoundError,
  NotAMemberError,
  CategoryNotFoundError,
  ChannelNotFoundError,
} from "../errors";

/**
 * Создание нового сервера.
 *
 * Выполняет полную инициализацию сервера:
 * 1. Создание записи в таблице `servers`
 * 2. Добавление создателя в `server_members` с ролью OWNER
 * 3. Создание дефолтной категории "General"
 * 4. Создание дефолтных каналов: "general" (TEXT), "Lounge" (VOICE)
 *
 * @param userId - Идентификатор пользователя-создателя
 * @param name - Название нового сервера
 * @returns Полная структура созданного сервера с категориями и каналами
 */
export async function createServer(
  userId: string,
  name: string
): Promise<IServerWithDetails> {
  /** Шаг 1: Создание сервера */
  const [newServer] = await db
    .insert(servers)
    .values({
      name,
      ownerId: userId,
    })
    .returning();

  /** Шаг 2: Добавление создателя как OWNER */
  await db.insert(serverMembers).values({
    userId,
    serverId: newServer.id,
    role: "OWNER",
  });

  /** Шаг 2.1: Создание роли @everyone с дефолтными правами */
  const [everyoneRole] = await db
    .insert(roles)
    .values({
      serverId: newServer.id,
      name: "@member",
      position: 0,
      permissions: Number(DEFAULT_EVERYONE_PERMISSIONS),
      color: "#99aab5",
      isHoisted: false,
    })
    .returning();

  /** Шаг 2.2: Назначение роли @everyone создателю */
  await db.insert(memberRoles).values({
    userId,
    serverId: newServer.id,
    roleId: everyoneRole.id,
  });

  /** Шаг 3: Создание дефолтной категории "General" */
  const [defaultCategory] = await db
    .insert(categories)
    .values({
      serverId: newServer.id,
      name: "Основная",
      position: 0,
    })
    .returning();

  /** Шаг 4: Создание дефолтных каналов */
  const defaultChannelsData = [
    {
      serverId: newServer.id,
      categoryId: defaultCategory.id,
      name: "general",
      type: "TEXT" as const,
      position: 0,
    },
    {
      serverId: newServer.id,
      categoryId: defaultCategory.id,
      name: "Lounge",
      type: "VOICE" as const,
      position: 1,
    },
  ];

  const createdChannels = await db
    .insert(channels)
    .values(defaultChannelsData)
    .returning();

  /** Формирование ответа */
  return {
    id: newServer.id,
    name: newServer.name,
    ownerId: newServer.ownerId,
    iconUrl: newServer.iconUrl,
    createdAt: newServer.createdAt,
    categories: [
      {
        id: defaultCategory.id,
        serverId: defaultCategory.serverId,
        name: defaultCategory.name,
        position: defaultCategory.position,
      },
    ],
    channels: createdChannels.map((ch) => ({
      id: ch.id,
      serverId: ch.serverId,
      categoryId: ch.categoryId,
      name: ch.name,
      type: ch.type as ChannelType,
      position: ch.position,
    })),
  };
}

/**
 * Получение списка серверов пользователя.
 *
 * Возвращает все серверы, в которых состоит пользователь,
 * через join таблиц server_members и servers.
 *
 * @param userId - Идентификатор пользователя
 * @returns Массив серверов пользователя
 */
export async function getUserServers(userId: string): Promise<IServer[]> {
  const memberships = await db
    .select({
      id: servers.id,
      name: servers.name,
      ownerId: servers.ownerId,
      iconUrl: servers.iconUrl,
      createdAt: servers.createdAt,
    })
    .from(serverMembers)
    .innerJoin(servers, eq(serverMembers.serverId, servers.id))
    .where(eq(serverMembers.userId, userId));

  return memberships;
}

/**
 * Получение детальной информации о сервере.
 *
 * Возвращает сервер с массивами категорий и каналов.
 * Проверяет, что запрашивающий пользователь является участником сервера.
 *
 * @param serverId - Идентификатор сервера
 * @param userId - Идентификатор запрашивающего пользователя
 * @returns Детальная информация о сервере
 * @throws ServerNotFoundError -- если сервер не существует
 * @throws NotAMemberError -- если пользователь не участник сервера
 */
export async function getServerDetails(
  serverId: string,
  userId: string
): Promise<IServerWithDetails> {
  /** Загрузка сервера */
  const [server] = await db
    .select()
    .from(servers)
    .where(eq(servers.id, serverId))
    .limit(1);

  if (!server) {
    throw new ServerNotFoundError();
  }

  /** Проверка членства пользователя */
  const [membership] = await db
    .select()
    .from(serverMembers)
    .where(
      and(
        eq(serverMembers.serverId, serverId),
        eq(serverMembers.userId, userId)
      )
    )
    .limit(1);

  if (!membership) {
    throw new NotAMemberError();
  }

  /** Загрузка категорий сервера (отсортированы по position) */
  const serverCategories = await db
    .select()
    .from(categories)
    .where(eq(categories.serverId, serverId))
    .orderBy(asc(categories.position));

  /** Загрузка каналов сервера (отсортированы по position) */
  const serverChannels = await db
    .select()
    .from(channels)
    .where(eq(channels.serverId, serverId))
    .orderBy(asc(channels.position));

  /** RBAC: фильтрация каналов по VIEW_CHANNEL */
  let visibleChannels = serverChannels;

  if (server.ownerId !== userId) {
    const channelPermissions = await Promise.all(
      serverChannels.map(async (ch) => {
        const perms = await computePermissions(serverId, ch.id, userId);
        return { channel: ch, canView: hasPermission(perms, Permissions.VIEW_CHANNEL) };
      })
    );
    visibleChannels = channelPermissions
      .filter((cp) => cp.canView)
      .map((cp) => cp.channel);
  }

  /** Множество ID категорий, у которых есть видимые каналы */
  const visibleCategoryIds = new Set(
    visibleChannels
      .filter((ch) => ch.categoryId)
      .map((ch) => ch.categoryId!)
  );

  /**
   * Фильтрация категорий:
   * - Владелец видит все категории (включая пустые)
   * - Пользователи с MANAGE_CATEGORIES видят все категории
   * - Остальные видят только категории с видимыми каналами
   */
  let filteredCategories = serverCategories;
  if (server.ownerId !== userId) {
    /** Для проверки серверного права используем первый видимый канал */
    let canManageCats = false;
    if (visibleChannels.length > 0) {
      const serverPerms = await computePermissions(serverId, visibleChannels[0].id, userId);
      canManageCats = hasPermission(serverPerms, Permissions.MANAGE_CATEGORIES);
    }
    if (!canManageCats) {
      filteredCategories = serverCategories.filter(
        (cat) => visibleCategoryIds.has(cat.id)
      );
    }
  }

  return {
    id: server.id,
    name: server.name,
    ownerId: server.ownerId,
    iconUrl: server.iconUrl,
    createdAt: server.createdAt,
    categories: filteredCategories.map((cat) => ({
      id: cat.id,
      serverId: cat.serverId,
      name: cat.name,
      position: cat.position,
    })),
    channels: visibleChannels.map((ch) => ({
      id: ch.id,
      serverId: ch.serverId,
      categoryId: ch.categoryId,
      name: ch.name,
      type: ch.type as ChannelType,
      position: ch.position,
    })),
  };
}

/**
 * Создание нового канала на сервере.
 *
 * Канал привязывается к серверу и опционально к категории.
 * Позиция определяется автоматически (количество существующих каналов).
 *
 * @param serverId - Идентификатор сервера
 * @param name - Название канала
 * @param type - Тип канала (TEXT или VOICE)
 * @param categoryId - Идентификатор категории (необязательный)
 * @returns Созданный канал
 * @throws ServerNotFoundError -- если сервер не существует
 * @throws CategoryNotFoundError -- если указанная категория не найдена
 */
export async function createChannel(
  serverId: string,
  name: string,
  type: string,
  categoryId?: string
): Promise<IChannel> {
  /** Проверка существования сервера */
  const [server] = await db
    .select({ id: servers.id })
    .from(servers)
    .where(eq(servers.id, serverId))
    .limit(1);

  if (!server) {
    throw new ServerNotFoundError();
  }

  /** Проверка существования категории (если указана) */
  if (categoryId) {
    const [category] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.id, categoryId),
          eq(categories.serverId, serverId)
        )
      )
      .limit(1);

    if (!category) {
      throw new CategoryNotFoundError();
    }
  }

  /** Определение позиции: количество существующих каналов на сервере */
  const existingChannels = await db
    .select({ id: channels.id })
    .from(channels)
    .where(eq(channels.serverId, serverId));

  const position = existingChannels.length;

  /** Создание канала */
  const [newChannel] = await db
    .insert(channels)
    .values({
      serverId,
      categoryId: categoryId ?? null,
      name,
      type,
      position,
    })
    .returning();

  return {
    id: newChannel.id,
    serverId: newChannel.serverId,
    categoryId: newChannel.categoryId,
    name: newChannel.name,
    type: newChannel.type as ChannelType,
    position: newChannel.position,
  };
}

/**
 * Проверка роли пользователя на сервере.
 *
 * Возвращает роль пользователя или null, если пользователь
 * не является участником сервера.
 *
 * @param serverId - Идентификатор сервера
 * @param userId - Идентификатор пользователя
 * @returns Роль участника или null
 */
export async function getMemberRole(
  serverId: string,
  userId: string
): Promise<string | null> {
  const [membership] = await db
    .select({ role: serverMembers.role })
    .from(serverMembers)
    .where(
      and(
        eq(serverMembers.serverId, serverId),
        eq(serverMembers.userId, userId)
      )
    )
    .limit(1);

  return membership?.role ?? null;
}

/**
 * Получение списка участников сервера с username.
 *
 * @param serverId - Идентификатор сервера
 * @param userId - Идентификатор запрашивающего (проверка членства)
 * @returns Массив участников { userId, username, role }
 */
export async function getServerMembers(
  serverId: string,
  userId: string
): Promise<Array<{ userId: string; username: string; role: string; avatarUrl: string | null; profileThemeSvg: string | null; roleIds: string[] }>> {
  /** Проверка членства */
  const role = await getMemberRole(serverId, userId);
  if (!role) {
    throw new NotAMemberError();
  }

  /** Загрузка участников с JOIN на users */
  const members = await db
    .select({
      userId: serverMembers.userId,
      username: users.username,
      role: serverMembers.role,
      avatarUrl: users.avatarUrl,
      profileThemeSvg: users.profileThemeSvg,
    })
    .from(serverMembers)
    .innerJoin(users, eq(serverMembers.userId, users.id))
    .where(eq(serverMembers.serverId, serverId));

  /** Загрузка RBAC ролей всех участников одним запросом */
  const allMemberRoles = await db
    .select({
      userId: memberRoles.userId,
      roleId: memberRoles.roleId,
    })
    .from(memberRoles)
    .where(eq(memberRoles.serverId, serverId));

  /** Группировка roleId по userId */
  const rolesByUser = new Map<string, string[]>();
  for (const mr of allMemberRoles) {
    const list = rolesByUser.get(mr.userId) ?? [];
    list.push(mr.roleId);
    rolesByUser.set(mr.userId, list);
  }

  return members.map((m) => ({
    userId: m.userId,
    username: m.username,
    role: m.role,
    avatarUrl: m.avatarUrl,
    profileThemeSvg: m.profileThemeSvg,
    roleIds: rolesByUser.get(m.userId) ?? [],
  }));
}

/**
 * Создание новой категории на сервере.
 *
 * Позиция определяется автоматически (количество существующих категорий).
 *
 * @param serverId - Идентификатор сервера
 * @param name - Название категории
 * @returns Созданная категория
 * @throws ServerNotFoundError -- если сервер не существует
 */
export async function createCategory(
  serverId: string,
  name: string
): Promise<ICategory> {
  /** Проверка существования сервера */
  const [server] = await db
    .select({ id: servers.id })
    .from(servers)
    .where(eq(servers.id, serverId))
    .limit(1);

  if (!server) {
    throw new ServerNotFoundError();
  }

  /** Определение позиции: количество существующих категорий */
  const existingCategories = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.serverId, serverId));

  const position = existingCategories.length;

  /** Создание категории */
  const [newCategory] = await db
    .insert(categories)
    .values({ serverId, name, position })
    .returning();

  return {
    id: newCategory.id,
    serverId: newCategory.serverId,
    name: newCategory.name,
    position: newCategory.position,
  };
}

/**
 * Удаление категории.
 *
 * Каналы, привязанные к этой категории, переводятся
 * в состояние без категории (categoryId = null).
 *
 * @param categoryId - Идентификатор категории
 * @throws CategoryNotFoundError -- если категория не найдена
 */
export async function deleteCategory(categoryId: string): Promise<void> {
  /** Проверка существования категории */
  const [cat] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);

  if (!cat) {
    throw new CategoryNotFoundError();
  }

  /** Перевод каналов в uncategorized */
  await db
    .update(channels)
    .set({ categoryId: null })
    .where(eq(channels.categoryId, categoryId));

  /** Удаление категории */
  await db.delete(categories).where(eq(categories.id, categoryId));
}

/**
 * Перемещение канала в другую категорию (или без категории).
 *
 * Обновляет categoryId и position канала.
 *
 * @param channelId - Идентификатор канала
 * @param categoryId - Новая категория (null для uncategorized)
 * @param position - Новая позиция
 * @throws ChannelNotFoundError -- если канал не найден
 * @throws CategoryNotFoundError -- если указанная категория не найдена
 */
export async function moveChannel(
  channelId: string,
  categoryId: string | null,
  position: number
): Promise<IChannel> {
  /** Проверка существования канала */
  const [channel] = await db
    .select()
    .from(channels)
    .where(eq(channels.id, channelId))
    .limit(1);

  if (!channel) {
    throw new ChannelNotFoundError();
  }

  /** Проверка существования категории (если указана) */
  if (categoryId) {
    const [cat] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.id, categoryId),
          eq(categories.serverId, channel.serverId)
        )
      )
      .limit(1);

    if (!cat) {
      throw new CategoryNotFoundError();
    }
  }

  /** Обновление позиции и категории */
  const [updated] = await db
    .update(channels)
    .set({ categoryId: categoryId ?? null, position })
    .where(eq(channels.id, channelId))
    .returning();

  return {
    id: updated.id,
    serverId: updated.serverId,
    categoryId: updated.categoryId,
    name: updated.name,
    type: updated.type as ChannelType,
    position: updated.position,
  };
}

/**
 * Изменение позиции категории.
 *
 * @param categoryId - Идентификатор категории
 * @param position - Новая позиция
 * @returns Обновлённая категория
 * @throws CategoryNotFoundError -- если категория не найдена
 */
export async function reorderCategory(
  categoryId: string,
  position: number
): Promise<ICategory> {
  const [cat] = await db
    .select()
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);

  if (!cat) {
    throw new CategoryNotFoundError();
  }

  const [updated] = await db
    .update(categories)
    .set({ position })
    .where(eq(categories.id, categoryId))
    .returning();

  return {
    id: updated.id,
    serverId: updated.serverId,
    name: updated.name,
    position: updated.position,
  };
}

/**
 * Переименование канала.
 *
 * @param channelId - Идентификатор канала
 * @param name - Новое название
 * @returns Обновлённый канал
 */
export async function renameChannel(
  channelId: string,
  name: string
): Promise<IChannel> {
  const [ch] = await db
    .select()
    .from(channels)
    .where(eq(channels.id, channelId))
    .limit(1);

  if (!ch) throw new ChannelNotFoundError();

  const [updated] = await db
    .update(channels)
    .set({ name })
    .where(eq(channels.id, channelId))
    .returning();

  return {
    id: updated.id,
    serverId: updated.serverId,
    categoryId: updated.categoryId,
    name: updated.name,
    type: updated.type as ChannelType,
    position: updated.position,
  };
}

/**
 * Переименование категории.
 *
 * @param categoryId - Идентификатор категории
 * @param name - Новое название
 * @returns Обновлённая категория
 */
export async function renameCategory(
  categoryId: string,
  name: string
): Promise<ICategory> {
  const [cat] = await db
    .select()
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);

  if (!cat) throw new CategoryNotFoundError();

  const [updated] = await db
    .update(categories)
    .set({ name })
    .where(eq(categories.id, categoryId))
    .returning();

  return {
    id: updated.id,
    serverId: updated.serverId,
    name: updated.name,
    position: updated.position,
  };
}

/**
 * Обновление информации о сервере (название).
 *
 * @param serverId - Идентификатор сервера
 * @param name - Новое название сервера
 * @returns Обновлённый сервер
 */
export async function updateServerInfo(
  serverId: string,
  name: string
): Promise<IServer> {
  const [srv] = await db
    .select()
    .from(servers)
    .where(eq(servers.id, serverId))
    .limit(1);

  if (!srv) throw new ServerNotFoundError();

  const [updated] = await db
    .update(servers)
    .set({ name })
    .where(eq(servers.id, serverId))
    .returning();

  return {
    id: updated.id,
    name: updated.name,
    ownerId: updated.ownerId,
    iconUrl: updated.iconUrl,
    createdAt: updated.createdAt,
  };
}
