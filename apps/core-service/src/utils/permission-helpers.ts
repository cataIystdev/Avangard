/**
 * Вспомогательные SQL-запросы для системы прав доступа
 *
 * Содержит функции для извлечения данных, необходимых
 * калькулятору прав: роли пользователя, переопределения
 * для каналов и категорий.
 *
 * @module utils/permission-helpers
 */

import {
  db,
  roles,
  memberRoles,
  channelOverwrites,
  categoryOverwrites,
  channels,
  servers,
  eq,
  and,
} from "@avangard/db";
import type { Role, ChannelOverwrite, CategoryOverwrite, Channel } from "@avangard/db";

/**
 * Получение всех ролей пользователя на указанном сервере.
 *
 * Возвращает массив ролей, назначенных пользователю через таблицу member_roles.
 * Результат включает роль @everyone (position=0), если она назначена.
 *
 * @param serverId - Идентификатор сервера
 * @param userId - Идентификатор пользователя
 * @returns Массив ролей пользователя на сервере
 */
export async function getUserRolesForServer(
  serverId: string,
  userId: string
): Promise<Role[]> {
  const userRoles = await db
    .select({
      id: roles.id,
      serverId: roles.serverId,
      name: roles.name,
      color: roles.color,
      position: roles.position,
      permissions: roles.permissions,
      isHoisted: roles.isHoisted,
    })
    .from(memberRoles)
    .innerJoin(roles, eq(memberRoles.roleId, roles.id))
    .where(
      and(
        eq(memberRoles.serverId, serverId),
        eq(memberRoles.userId, userId)
      )
    );

  return userRoles;
}

/**
 * Получение роли @everyone для указанного сервера.
 *
 * Роль @everyone имеет position=0 и создается автоматически
 * при создании сервера. Она определяет базовые права всех участников.
 *
 * @param serverId - Идентификатор сервера
 * @returns Роль @everyone или null
 */
export async function getEveryoneRole(serverId: string): Promise<Role | null> {
  const [role] = await db
    .select()
    .from(roles)
    .where(
      and(
        eq(roles.serverId, serverId),
        eq(roles.position, 0)
      )
    )
    .limit(1);

  return role ?? null;
}

/**
 * Получение переопределений прав для указанного канала.
 *
 * Возвращает все записи channel_overwrites, включая
 * переопределения для ролей (subject_type='ROLE')
 * и конкретных участников (subject_type='MEMBER').
 *
 * @param channelId - Идентификатор канала
 * @returns Массив переопределений для канала
 */
export async function getChannelOverwrites(
  channelId: string
): Promise<ChannelOverwrite[]> {
  return db
    .select()
    .from(channelOverwrites)
    .where(eq(channelOverwrites.channelId, channelId));
}

/**
 * Получение переопределений прав для указанной категории.
 *
 * @param categoryId - Идентификатор категории
 * @returns Массив переопределений для категории
 */
export async function getCategoryOverwrites(
  categoryId: string
): Promise<CategoryOverwrite[]> {
  return db
    .select()
    .from(categoryOverwrites)
    .where(eq(categoryOverwrites.categoryId, categoryId));
}

/**
 * Получение данных канала по идентификатору.
 *
 * Используется для определения serverId и categoryId канала,
 * которые необходимы для полного вычисления прав.
 *
 * @param channelId - Идентификатор канала
 * @returns Данные канала или null
 */
export async function getChannelById(channelId: string): Promise<Channel | null> {
  const [channel] = await db
    .select()
    .from(channels)
    .where(eq(channels.id, channelId))
    .limit(1);

  return channel ?? null;
}

/**
 * Проверка, является ли пользователь владельцем сервера.
 *
 * Владелец сервера всегда получает полный доступ,
 * минуя систему ролей и переопределений.
 *
 * @param serverId - Идентификатор сервера
 * @param userId - Идентификатор пользователя
 * @returns true, если пользователь является владельцем
 */
export async function isServerOwner(
  serverId: string,
  userId: string
): Promise<boolean> {
  const [server] = await db
    .select({ ownerId: servers.ownerId })
    .from(servers)
    .where(eq(servers.id, serverId))
    .limit(1);

  return server?.ownerId === userId;
}

/**
 * Получение максимальной позиции среди ролей пользователя.
 *
 * Используется для проверки иерархии: пользователь не может
 * редактировать или назначать роли с position >= своей максимальной.
 *
 * @param serverId - Идентификатор сервера
 * @param userId - Идентификатор пользователя
 * @returns Максимальная позиция роли пользователя
 */
export async function getUserHighestRolePosition(
  serverId: string,
  userId: string
): Promise<number> {
  const userRoles = await getUserRolesForServer(serverId, userId);

  if (userRoles.length === 0) {
    return 0;
  }

  return Math.max(...userRoles.map((r) => r.position));
}
