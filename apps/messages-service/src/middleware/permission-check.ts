/**
 * Проверка прав доступа (RBAC) для Messages Service
 *
 * Вычисляет финальную маску прав пользователя для конкретного канала
 * на основе иерархии ролей, overwrites категорий и каналов.
 *
 * Алгоритм (Discord-совместимый):
 *   1. Владелец сервера → ALL_PERMISSIONS
 *   2. Base = OR всех ролей пользователя + @member (position=0)
 *   3. ADMINISTRATOR → ALL_PERMISSIONS
 *   4. Apply category overwrites (ROLE → MEMBER)
 *   5. Apply channel overwrites (ROLE → MEMBER)
 *
 * @module middleware/permission-check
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
import { PermissionDeniedError } from "../errors";

/**
 * Вычисление базовых прав: OR всех ролей пользователя + @member.
 */
function computeBasePermissions(
  userRolePerms: bigint[],
  everyonePerms: bigint
): bigint {
  let base = everyonePerms;

  for (const perm of userRolePerms) {
    base |= perm;
  }

  if ((base & Permissions.ADMINISTRATOR) === Permissions.ADMINISTRATOR) {
    return ALL_PERMISSIONS;
  }

  return base;
}

/**
 * Применение overwrites к маске прав.
 */
function applyOverwrites(
  base: bigint,
  overwrites: Array<{ subjectId: string; subjectType: string; allow: number; deny: number }>,
  userRoleIds: Set<string>,
  userId: string
): bigint {
  let permissions = base;

  // Шаг 1: Агрегация ROLE-переопределений
  let roleAllow = 0n;
  let roleDeny = 0n;

  for (const ow of overwrites) {
    if (ow.subjectType === "ROLE" && userRoleIds.has(ow.subjectId)) {
      roleAllow |= BigInt(ow.allow);
      roleDeny |= BigInt(ow.deny);
    }
  }

  permissions = (permissions & ~roleDeny) | roleAllow;

  // Шаг 2: MEMBER-переопределения (высший приоритет)
  for (const ow of overwrites) {
    if (ow.subjectType === "MEMBER" && ow.subjectId === userId) {
      permissions = (permissions & ~BigInt(ow.deny)) | BigInt(ow.allow);
    }
  }

  return permissions;
}

/**
 * Вычисление финальной маски прав пользователя для канала.
 *
 * @param channelId - ID канала
 * @param userId - ID пользователя
 * @returns Финальная маска прав (bigint)
 */
async function computePermissions(
  channelId: string,
  userId: string
): Promise<bigint> {
  // Загрузка канала → serverId, categoryId
  const [channel] = await db
    .select({
      serverId: channels.serverId,
      categoryId: channels.categoryId,
    })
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

  if (server?.ownerId === userId) {
    return ALL_PERMISSIONS;
  }

  // Загрузка ролей пользователя и @member роли параллельно
  const [userRolesResult, everyoneRoleResult] = await Promise.all([
    db
      .select({
        id: roles.id,
        permissions: roles.permissions,
      })
      .from(memberRoles)
      .innerJoin(roles, eq(memberRoles.roleId, roles.id))
      .where(
        and(
          eq(memberRoles.serverId, serverId),
          eq(memberRoles.userId, userId)
        )
      ),
    db
      .select({
        id: roles.id,
        permissions: roles.permissions,
      })
      .from(roles)
      .where(
        and(
          eq(roles.serverId, serverId),
          eq(roles.position, 0)
        )
      )
      .limit(1),
  ]);

  const everyonePerms = everyoneRoleResult[0]
    ? BigInt(everyoneRoleResult[0].permissions)
    : 0n;

  const userRolePerms = userRolesResult.map((r) => BigInt(r.permissions));

  // Вычисление базовых прав
  let permissions = computeBasePermissions(userRolePerms, everyonePerms);

  if (permissions === ALL_PERMISSIONS) {
    return ALL_PERMISSIONS;
  }

  // Формирование Set ролей пользователя (включая @member)
  const userRoleIds = new Set(userRolesResult.map((r) => r.id));
  if (everyoneRoleResult[0]) {
    userRoleIds.add(everyoneRoleResult[0].id);
  }

  // Применение overwrites категории
  if (channel.categoryId) {
    const catOws = await db
      .select()
      .from(categoryOverwrites)
      .where(eq(categoryOverwrites.categoryId, channel.categoryId));

    if (catOws.length > 0) {
      permissions = applyOverwrites(permissions, catOws, userRoleIds, userId);
    }
  }

  // Применение overwrites канала
  const chanOws = await db
    .select()
    .from(channelOverwrites)
    .where(eq(channelOverwrites.channelId, channelId));

  if (chanOws.length > 0) {
    permissions = applyOverwrites(permissions, chanOws, userRoleIds, userId);
  }

  return permissions;
}

/**
 * Проверка наличия конкретного права у пользователя в канале.
 *
 * Вычисляет полную маску прав с учётом ролей, overwrites и иерархии.
 * Выбрасывает PermissionDeniedError при отсутствии требуемого права.
 *
 * @param channelId - ID канала
 * @param userId - ID пользователя
 * @param permission - Требуемый бит права (bigint)
 * @param permissionName - Название права для сообщения об ошибке
 * @throws PermissionDeniedError
 */
export async function verifyPermission(
  channelId: string,
  userId: string,
  permission: bigint,
  permissionName?: string
): Promise<void> {
  const mask = await computePermissions(channelId, userId);

  if (!hasPermission(mask, permission)) {
    throw new PermissionDeniedError(
      permissionName
        ? `Отсутствует разрешение: ${permissionName}`
        : "Недостаточно прав для выполнения действия"
    );
  }
}
