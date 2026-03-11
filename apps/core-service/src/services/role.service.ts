/**
 * Бизнес-логика управления ролями
 *
 * Содержит функции CRUD для ролей сервера:
 * создание, обновление, удаление, получение списка,
 * назначение и снятие ролей с участников.
 *
 * Все операции включают проверку иерархии ролей:
 * пользователь не может управлять ролями с position >= своей.
 *
 * @module services/role
 */

import {
  db,
  roles,
  memberRoles,
  serverMembers,
  eq,
  and,
  asc,
} from "@avangard/db";
import type { IRole } from "@avangard/types";
import {
  RoleNotFoundError,
  CannotModifyHigherRoleError,
  CannotDeleteEveryoneRoleError,
  NotAMemberError,
} from "../errors";

/**
 * Преобразование записи роли из БД в публичный интерфейс.
 *
 * @param role - Запись роли из БД
 * @returns Публичные данные роли
 */
function toIRole(role: {
  id: string;
  serverId: string;
  name: string;
  color: string;
  position: number;
  permissions: number;
  isHoisted: boolean;
}): IRole {
  return {
    id: role.id,
    serverId: role.serverId,
    name: role.name,
    color: role.color,
    position: role.position,
    permissions: String(role.permissions),
    isHoisted: role.isHoisted,
  };
}

/**
 * Получение списка всех ролей сервера.
 *
 * Роли отсортированы по position по возрастанию
 * (от @everyone до самой высокой).
 *
 * @param serverId - Идентификатор сервера
 * @returns Массив ролей сервера
 */
export async function getRoles(serverId: string): Promise<IRole[]> {
  const serverRoles = await db
    .select()
    .from(roles)
    .where(eq(roles.serverId, serverId))
    .orderBy(asc(roles.position));

  return serverRoles.map(toIRole);
}

/**
 * Создание новой роли на сервере.
 *
 * Позиция новой роли определяется автоматически:
 * max(position) + 1 среди существующих ролей.
 *
 * @param serverId - Идентификатор сервера
 * @param name - Название роли
 * @param permissions - Битовая маска прав (строка bigint)
 * @param color - HEX-цвет роли
 * @param isHoisted - Отображать участников отдельно
 * @returns Созданная роль
 */
export async function createRole(
  serverId: string,
  name: string,
  permissions: string = "0",
  color: string = "#99aab5",
  isHoisted: boolean = false
): Promise<IRole> {
  /** Определение позиции: максимальная + 1 */
  const existingRoles = await db
    .select({ position: roles.position })
    .from(roles)
    .where(eq(roles.serverId, serverId));

  const maxPosition = existingRoles.length > 0
    ? Math.max(...existingRoles.map((r) => r.position))
    : 0;

  const [newRole] = await db
    .insert(roles)
    .values({
      serverId,
      name,
      color,
      position: maxPosition + 1,
      permissions: Number(permissions),
      isHoisted,
    })
    .returning();

  return toIRole(newRole);
}

/**
 * Обновление существующей роли.
 *
 * Проверяет иерархию: вызывающий не может редактировать
 * роли с position >= своей максимальной роли.
 * Владелец сервера имеет безусловный доступ.
 *
 * @param serverId - Идентификатор сервера
 * @param roleId - Идентификатор роли
 * @param callerHighestPosition - Максимальная позиция роли вызывающего
 * @param isOwner - Является ли вызывающий владельцем сервера
 * @param updates - Обновляемые поля
 * @returns Обновленная роль
 * @throws RoleNotFoundError -- если роль не найдена
 * @throws CannotModifyHigherRoleError -- если роль выше вызывающего
 */
export async function updateRole(
  serverId: string,
  roleId: string,
  callerHighestPosition: number,
  isOwner: boolean,
  updates: {
    name?: string;
    color?: string;
    permissions?: string;
    position?: number;
    isHoisted?: boolean;
  }
): Promise<IRole> {
  /** Проверка существования роли */
  const [existingRole] = await db
    .select()
    .from(roles)
    .where(and(eq(roles.id, roleId), eq(roles.serverId, serverId)))
    .limit(1);

  if (!existingRole) {
    throw new RoleNotFoundError();
  }

  /** Проверка иерархии: нельзя редактировать роли выше или равные своей */
  if (!isOwner && existingRole.position >= callerHighestPosition) {
    throw new CannotModifyHigherRoleError();
  }

  /** Формирование объекта обновления */
  const updateData: Record<string, unknown> = {};
  if (updates.name !== undefined) updateData.name = updates.name;
  if (updates.color !== undefined) updateData.color = updates.color;
  if (updates.permissions !== undefined) updateData.permissions = Number(updates.permissions);
  if (updates.position !== undefined) updateData.position = updates.position;
  if (updates.isHoisted !== undefined) updateData.isHoisted = updates.isHoisted;

  if (Object.keys(updateData).length === 0) {
    return toIRole(existingRole);
  }

  const [updated] = await db
    .update(roles)
    .set(updateData)
    .where(eq(roles.id, roleId))
    .returning();

  return toIRole(updated);
}

/**
 * Удаление роли.
 *
 * Роль @everyone (position=0) нельзя удалить.
 * Каскадное удаление: все записи в member_roles удаляются автоматически.
 *
 * @param serverId - Идентификатор сервера
 * @param roleId - Идентификатор роли
 * @param callerHighestPosition - Максимальная позиция роли вызывающего
 * @param isOwner - Является ли вызывающий владельцем сервера
 * @throws RoleNotFoundError, CannotDeleteEveryoneRoleError, CannotModifyHigherRoleError
 */
export async function deleteRole(
  serverId: string,
  roleId: string,
  callerHighestPosition: number,
  isOwner: boolean
): Promise<void> {
  const [existingRole] = await db
    .select()
    .from(roles)
    .where(and(eq(roles.id, roleId), eq(roles.serverId, serverId)))
    .limit(1);

  if (!existingRole) {
    throw new RoleNotFoundError();
  }

  if (existingRole.position === 0) {
    throw new CannotDeleteEveryoneRoleError();
  }

  if (!isOwner && existingRole.position >= callerHighestPosition) {
    throw new CannotModifyHigherRoleError();
  }

  await db.delete(roles).where(eq(roles.id, roleId));
}

/**
 * Назначение роли участнику сервера.
 *
 * Проверяет, что пользователь является участником сервера
 * и что у него ещё нет этой роли.
 *
 * @param serverId - Идентификатор сервера
 * @param userId - Идентификатор пользователя
 * @param roleId - Идентификатор роли
 * @param callerHighestPosition - Максимальная позиция роли вызывающего
 * @param isOwner - Является ли вызывающий владельцем
 * @throws NotAMemberError, RoleNotFoundError, CannotModifyHigherRoleError
 */
export async function assignRole(
  serverId: string,
  userId: string,
  roleId: string,
  callerHighestPosition: number,
  isOwner: boolean
): Promise<void> {
  /** Проверка членства целевого пользователя */
  const [membership] = await db
    .select()
    .from(serverMembers)
    .where(
      and(eq(serverMembers.serverId, serverId), eq(serverMembers.userId, userId))
    )
    .limit(1);

  if (!membership) {
    throw new NotAMemberError("Целевой пользователь не является участником сервера");
  }

  /** Проверка существования роли и иерархии */
  const [role] = await db
    .select()
    .from(roles)
    .where(and(eq(roles.id, roleId), eq(roles.serverId, serverId)))
    .limit(1);

  if (!role) {
    throw new RoleNotFoundError();
  }

  if (!isOwner && role.position >= callerHighestPosition) {
    throw new CannotModifyHigherRoleError(
      "Нельзя назначать роли с позицией выше или равной вашей"
    );
  }

  /** Вставка с игнорированием дубликатов */
  await db
    .insert(memberRoles)
    .values({ userId, serverId, roleId })
    .onConflictDoNothing();
}

/**
 * Снятие роли с участника сервера.
 *
 * @param serverId - Идентификатор сервера
 * @param userId - Идентификатор пользователя
 * @param roleId - Идентификатор роли
 * @param callerHighestPosition - Максимальная позиция роли вызывающего
 * @param isOwner - Является ли вызывающий владельцем
 * @throws RoleNotFoundError, CannotModifyHigherRoleError
 */
export async function removeRole(
  serverId: string,
  userId: string,
  roleId: string,
  callerHighestPosition: number,
  isOwner: boolean
): Promise<void> {
  /** Проверка существования роли и иерархии */
  const [role] = await db
    .select()
    .from(roles)
    .where(and(eq(roles.id, roleId), eq(roles.serverId, serverId)))
    .limit(1);

  if (!role) {
    throw new RoleNotFoundError();
  }

  if (!isOwner && role.position >= callerHighestPosition) {
    throw new CannotModifyHigherRoleError(
      "Нельзя снимать роли с позицией выше или равной вашей"
    );
  }

  await db
    .delete(memberRoles)
    .where(
      and(eq(memberRoles.userId, userId), eq(memberRoles.roleId, roleId))
    );
}
