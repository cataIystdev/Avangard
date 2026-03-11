/**
 * RBAC Permission Check для Voice Service
 *
 * Вычисляет финальную маску прав пользователя для канала,
 * используя алгоритм Discord: base perms → category overwrites → channel overwrites.
 *
 * @module services/permission-check
 */

import {
  db,
  roles,
  memberRoles,
  channels,
  servers,
  channelOverwrites,
  categoryOverwrites,
  eq,
  and,
} from "@avangard/db";
import { Permissions, ALL_PERMISSIONS, hasPermission } from "@avangard/types";
import { ForbiddenError } from "../errors";

/**
 * Вычисление финальной маски прав пользователя для канала.
 */
export async function computeChannelPermissions(
  channelId: string,
  userId: string
): Promise<bigint> {
  const [channel] = await db
    .select({ serverId: channels.serverId, categoryId: channels.categoryId })
    .from(channels)
    .where(eq(channels.id, channelId))
    .limit(1);

  if (!channel) return 0n;

  const { serverId } = channel;

  // Проверка владельца
  const [server] = await db
    .select({ ownerId: servers.ownerId })
    .from(servers)
    .where(eq(servers.id, serverId))
    .limit(1);

  if (server?.ownerId === userId) return ALL_PERMISSIONS;

  // Загрузка ролей пользователя и @member роли
  const [userRolesResult, everyoneRoleResult] = await Promise.all([
    db
      .select({ id: roles.id, permissions: roles.permissions })
      .from(memberRoles)
      .innerJoin(roles, eq(memberRoles.roleId, roles.id))
      .where(and(eq(memberRoles.serverId, serverId), eq(memberRoles.userId, userId))),
    db
      .select({ id: roles.id, permissions: roles.permissions })
      .from(roles)
      .where(and(eq(roles.serverId, serverId), eq(roles.position, 0)))
      .limit(1),
  ]);

  const everyonePerms = everyoneRoleResult[0] ? BigInt(everyoneRoleResult[0].permissions) : 0n;
  let permissions = everyonePerms;

  for (const r of userRolesResult) {
    permissions |= BigInt(r.permissions);
  }

  if ((permissions & Permissions.ADMINISTRATOR) === Permissions.ADMINISTRATOR) {
    return ALL_PERMISSIONS;
  }

  // Overwrites
  const userRoleIds = new Set(userRolesResult.map((r) => r.id));
  if (everyoneRoleResult[0]) userRoleIds.add(everyoneRoleResult[0].id);

  const applyOverwrites = (
    base: bigint,
    ows: Array<{ subjectId: string; subjectType: string; allow: number; deny: number }>
  ): bigint => {
    let result = base;
    let roleAllow = 0n, roleDeny = 0n;

    for (const ow of ows) {
      if (ow.subjectType === "ROLE" && userRoleIds.has(ow.subjectId)) {
        roleAllow |= BigInt(ow.allow);
        roleDeny |= BigInt(ow.deny);
      }
    }

    result = (result & ~roleDeny) | roleAllow;

    for (const ow of ows) {
      if (ow.subjectType === "MEMBER" && ow.subjectId === userId) {
        result = (result & ~BigInt(ow.deny)) | BigInt(ow.allow);
      }
    }

    return result;
  };

  if (channel.categoryId) {
    const catOws = await db
      .select()
      .from(categoryOverwrites)
      .where(eq(categoryOverwrites.categoryId, channel.categoryId));

    if (catOws.length > 0) permissions = applyOverwrites(permissions, catOws);
  }

  const chanOws = await db
    .select()
    .from(channelOverwrites)
    .where(eq(channelOverwrites.channelId, channelId));

  if (chanOws.length > 0) permissions = applyOverwrites(permissions, chanOws);

  return permissions;
}

/**
 * Проверка конкретного права в канале.
 *
 * @throws Error с описанием отсутствующего права
 */
export async function verifyChannelPermission(
  channelId: string,
  userId: string,
  permission: bigint,
  permissionName?: string
): Promise<void> {
  const mask = await computeChannelPermissions(channelId, userId);

  if (!hasPermission(mask, permission)) {
    throw new ForbiddenError(
      permissionName
        ? `Отсутствует разрешение: ${permissionName}`
        : "Недостаточно прав для выполнения действия"
    );
  }
}
