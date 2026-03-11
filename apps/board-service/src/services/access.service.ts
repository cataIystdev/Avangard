/**
 * Сервис проверки доступа к ресурсам
 *
 * Проверяет членство пользователя на сервере перед
 * выполнением операций с досками/колонками/карточками.
 * Вычисляет RBAC-права для операций управления.
 *
 * @module services/access
 */

import { db, serverMembers, servers, roles, memberRoles, eq, and } from "@avangard/db";
import { Permissions, ALL_PERMISSIONS, hasPermission } from "@avangard/types";

/**
 * Проверяет, является ли пользователь участником сервера.
 */
export async function isServerMember(
  serverId: string,
  userId: string
): Promise<boolean> {
  const [member] = await db
    .select()
    .from(serverMembers)
    .where(
      and(
        eq(serverMembers.serverId, serverId),
        eq(serverMembers.userId, userId)
      )
    )
    .limit(1);

  return !!member;
}

/**
 * Получает роль пользователя на сервере.
 */
export async function getMemberRole(
  serverId: string,
  userId: string
): Promise<string | null> {
  const [member] = await db
    .select({ role: serverMembers.role })
    .from(serverMembers)
    .where(
      and(
        eq(serverMembers.serverId, serverId),
        eq(serverMembers.userId, userId)
      )
    )
    .limit(1);

  return member?.role ?? null;
}

/**
 * Вычисление серверных прав пользователя.
 *
 * Owner → ALL, иначе OR(@member + user roles), ADMINISTRATOR → ALL.
 */
export async function computeServerPermissions(
  serverId: string,
  userId: string
): Promise<bigint> {
  // Проверка владельца
  const [server] = await db
    .select({ ownerId: servers.ownerId })
    .from(servers)
    .where(eq(servers.id, serverId))
    .limit(1);

  if (server?.ownerId === userId) return ALL_PERMISSIONS;

  // Загрузка ролей
  const [userRolesResult, everyoneResult] = await Promise.all([
    db
      .select({ permissions: roles.permissions })
      .from(memberRoles)
      .innerJoin(roles, eq(memberRoles.roleId, roles.id))
      .where(and(eq(memberRoles.serverId, serverId), eq(memberRoles.userId, userId))),
    db
      .select({ permissions: roles.permissions })
      .from(roles)
      .where(and(eq(roles.serverId, serverId), eq(roles.position, 0)))
      .limit(1),
  ]);

  let perms = everyoneResult[0] ? BigInt(everyoneResult[0].permissions) : 0n;

  for (const r of userRolesResult) {
    perms |= BigInt(r.permissions);
  }

  if ((perms & Permissions.ADMINISTRATOR) === Permissions.ADMINISTRATOR) {
    return ALL_PERMISSIONS;
  }

  return perms;
}
