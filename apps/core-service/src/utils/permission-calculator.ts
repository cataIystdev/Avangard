/**
 * Калькулятор прав доступа (Permission Calculator)
 *
 * Реализует алгоритм вычисления финальной маски прав пользователя
 * для конкретного канала с учетом иерархии:
 *   1. Базовые права (OR всех ролей пользователя)
 *   2. Переопределения на уровне категории
 *   3. Переопределения на уровне канала
 *
 * Владелец сервера и пользователи с битом ADMINISTRATOR
 * автоматически получают полный доступ.
 *
 * @module utils/permission-calculator
 */

import { Permissions, ALL_PERMISSIONS } from "@avangard/types";
import type { Role, ChannelOverwrite, CategoryOverwrite } from "@avangard/db";
import {
  getUserRolesForServer,
  getEveryoneRole,
  getChannelOverwrites,
  getCategoryOverwrites,
  getChannelById,
  isServerOwner,
} from "./permission-helpers";

/**
 * Вычисление базовых прав пользователя на сервере.
 *
 * Объединяет (OR) маски permissions всех ролей пользователя,
 * включая роль @everyone.
 *
 * Если результат содержит бит ADMINISTRATOR, немедленно
 * возвращается полная маска (ALL_PERMISSIONS).
 *
 * @param userRoles - Массив ролей, назначенных пользователю
 * @param everyoneRole - Роль @everyone сервера
 * @returns Базовая маска прав (bigint)
 */
export function computeBasePermissions(
  userRoles: Role[],
  everyoneRole: Role | null
): bigint {
  /** Начинаем с прав @everyone */
  let base = everyoneRole ? BigInt(everyoneRole.permissions) : 0n;

  /** Объединяем права всех назначенных ролей */
  for (const role of userRoles) {
    base |= BigInt(role.permissions);
  }

  /** Если ADMINISTRATOR -- полный доступ */
  if ((base & Permissions.ADMINISTRATOR) === Permissions.ADMINISTRATOR) {
    return ALL_PERMISSIONS;
  }

  return base;
}

/**
 * Применение переопределений (overwrites) к маске прав.
 *
 * Алгоритм (Discord-совместимый):
 * 1. Сначала применяются переопределения РОЛЕЙ:
 *    - Собираются все deny и allow битов ролей пользователя
 *    - base = (base & ~aggregatedDeny) | aggregatedAllow
 * 2. Затем применяются переопределения ПОЛЬЗОВАТЕЛЯ (MEMBER):
 *    - base = (base & ~memberDeny) | memberAllow
 *
 * MEMBER-переопределения имеют приоритет над ROLE-переопределениями.
 *
 * @param base - Текущая маска прав
 * @param overwrites - Массив переопределений (канала или категории)
 * @param userRoleIds - Идентификаторы ролей пользователя
 * @param userId - Идентификатор пользователя
 * @returns Обновленная маска прав
 */
export function applyOverwrites(
  base: bigint,
  overwrites: Array<{ subjectId: string; subjectType: string; allow: number; deny: number }>,
  userRoleIds: Set<string>,
  userId: string
): bigint {
  let permissions = base;

  /**
   * Шаг 1: Агрегация переопределений ролей.
   *
   * Для каждой роли пользователя собираем все allow/deny биты.
   * OR по всем ролям, затем применяем: deny снимает, allow добавляет.
   */
  let roleAllow = 0n;
  let roleDeny = 0n;

  for (const overwrite of overwrites) {
    if (overwrite.subjectType === "ROLE" && userRoleIds.has(overwrite.subjectId)) {
      roleAllow |= BigInt(overwrite.allow);
      roleDeny |= BigInt(overwrite.deny);
    }
  }

  permissions = (permissions & ~roleDeny) | roleAllow;

  /**
   * Шаг 2: Применение переопределений конкретного пользователя.
   *
   * MEMBER-level переопределения имеют высший приоритет
   * и перекрывают агрегированные ROLE-переопределения.
   */
  for (const overwrite of overwrites) {
    if (overwrite.subjectType === "MEMBER" && overwrite.subjectId === userId) {
      permissions = (permissions & ~BigInt(overwrite.deny)) | BigInt(overwrite.allow);
    }
  }

  return permissions;
}

/**
 * Вычисление финальной маски прав пользователя для конкретного канала.
 *
 * Полный алгоритм:
 * 1. Проверка владельца сервера -> ALL_PERMISSIONS
 * 2. Вычисление базовых прав (OR всех ролей)
 * 3. Проверка ADMINISTRATOR -> ALL_PERMISSIONS
 * 4. Применение переопределений категории (если канал в категории)
 * 5. Применение переопределений канала
 *
 * @param serverId - Идентификатор сервера
 * @param channelId - Идентификатор канала
 * @param userId - Идентификатор пользователя
 * @returns Финальная маска прав (bigint)
 */
export async function computePermissions(
  serverId: string,
  channelId: string,
  userId: string
): Promise<bigint> {
  /** Шаг 1: Владелец сервера имеет полный доступ */
  const ownerCheck = await isServerOwner(serverId, userId);
  if (ownerCheck) {
    return ALL_PERMISSIONS;
  }

  /** Шаг 2: Загрузка ролей пользователя и роли @everyone */
  const [userRoles, everyoneRole] = await Promise.all([
    getUserRolesForServer(serverId, userId),
    getEveryoneRole(serverId),
  ]);

  /** Шаг 3: Вычисление базовых прав */
  let permissions = computeBasePermissions(userRoles, everyoneRole);

  /** ADMINISTRATOR получает полный доступ (уже обработано в computeBasePermissions) */
  if (permissions === ALL_PERMISSIONS) {
    return ALL_PERMISSIONS;
  }

  /** Шаг 4: Загрузка данных канала */
  const channel = await getChannelById(channelId);
  if (!channel) {
    return permissions;
  }

  /** Формирование Set идентификаторов ролей пользователя */
  const userRoleIds = new Set(userRoles.map((r) => r.id));

  /** Включаем @everyone в Set ролей */
  if (everyoneRole) {
    userRoleIds.add(everyoneRole.id);
  }

  /** Шаг 5: Применение переопределений категории */
  if (channel.categoryId) {
    const catOverwrites = await getCategoryOverwrites(channel.categoryId);
    if (catOverwrites.length > 0) {
      permissions = applyOverwrites(permissions, catOverwrites, userRoleIds, userId);
    }
  }

  /** Шаг 6: Применение переопределений канала (высший приоритет) */
  const chanOverwrites = await getChannelOverwrites(channelId);
  if (chanOverwrites.length > 0) {
    permissions = applyOverwrites(permissions, chanOverwrites, userRoleIds, userId);
  }

  return permissions;
}

/**
 * Вычисление прав пользователя на уровне сервера (без канала).
 *
 * Используется для операций, не привязанных к конкретному каналу:
 * управление ролями, настройки сервера, кик/бан участников.
 *
 * @param serverId - Идентификатор сервера
 * @param userId - Идентификатор пользователя
 * @returns Базовая маска прав на сервере (bigint)
 */
export async function computeServerPermissions(
  serverId: string,
  userId: string
): Promise<bigint> {
  /** Владелец сервера имеет полный доступ */
  const ownerCheck = await isServerOwner(serverId, userId);
  if (ownerCheck) {
    return ALL_PERMISSIONS;
  }

  const [userRoles, everyoneRole] = await Promise.all([
    getUserRolesForServer(serverId, userId),
    getEveryoneRole(serverId),
  ]);

  return computeBasePermissions(userRoles, everyoneRole);
}
