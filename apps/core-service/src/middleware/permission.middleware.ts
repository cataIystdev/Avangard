/**
 * Middleware проверки прав доступа (RBAC)
 *
 * Предоставляет фабричную функцию для создания Elysia-middleware,
 * которое проверяет наличие конкретного бита прав у пользователя
 * перед выполнением обработчика маршрута.
 *
 * Поддерживает два режима:
 * - Серверный: проверяет права на уровне сервера (по serverId)
 * - Канальный: проверяет права с учетом переопределений канала
 *
 * @module middleware/permission
 */

import { hasPermission } from "@avangard/types";
import { computePermissions, computeServerPermissions } from "../utils/permission-calculator";
import { isServerOwner } from "../utils/permission-helpers";
import { extractUserId } from "./auth.middleware";
import { InsufficientPermissionsError, NotAMemberError } from "../errors";

/**
 * Проверка прав пользователя для операций на уровне сервера.
 *
 * Извлекает userId из заголовков, вычисляет серверные права
 * и проверяет наличие требуемого бита.
 *
 * @param headers - Заголовки запроса (содержат X-User-Id)
 * @param serverId - Идентификатор сервера
 * @param permissionBit - Требуемый бит права
 * @throws InsufficientPermissionsError -- если права недостаточны
 */
export async function requireServerPermission(
  headers: Record<string, string | undefined>,
  serverId: string,
  permissionBit: bigint
): Promise<string> {
  const userId = extractUserId(headers);

  const permissions = await computeServerPermissions(serverId, userId);

  if (!hasPermission(permissions, permissionBit)) {
    throw new InsufficientPermissionsError();
  }

  return userId;
}

/**
 * Проверка прав пользователя для операций на уровне канала.
 *
 * Вычисляет полную маску прав с учетом иерархии:
 * Base -> Category Overwrites -> Channel Overwrites.
 *
 * @param headers - Заголовки запроса
 * @param serverId - Идентификатор сервера
 * @param channelId - Идентификатор канала
 * @param permissionBit - Требуемый бит права
 * @throws InsufficientPermissionsError -- если права недостаточны
 */
export async function requireChannelPermission(
  headers: Record<string, string | undefined>,
  serverId: string,
  channelId: string,
  permissionBit: bigint
): Promise<string> {
  const userId = extractUserId(headers);

  const permissions = await computePermissions(serverId, channelId, userId);

  if (!hasPermission(permissions, permissionBit)) {
    throw new InsufficientPermissionsError();
  }

  return userId;
}

/**
 * Проверка, является ли пользователь владельцем сервера.
 *
 * Используется для операций, доступных только владельцу.
 *
 * @param headers - Заголовки запроса
 * @param serverId - Идентификатор сервера
 * @returns userId вызывающего
 * @throws InsufficientPermissionsError -- если не владелец
 */
export async function requireOwner(
  headers: Record<string, string | undefined>,
  serverId: string
): Promise<string> {
  const userId = extractUserId(headers);

  const isOwner = await isServerOwner(serverId, userId);

  if (!isOwner) {
    throw new InsufficientPermissionsError("Только владелец сервера может выполнить эту операцию");
  }

  return userId;
}

/**
 * Получение данных вызывающего для операций с ролями.
 *
 * Возвращает userId и информацию о его правах:
 * является ли владельцем и максимальную позицию роли.
 * Используется в CRUD-операциях с ролями для проверки иерархии.
 *
 * @param headers - Заголовки запроса
 * @param serverId - Идентификатор сервера
 * @returns Объект с userId, isOwner, highestPosition
 */
export async function getCallerRoleContext(
  headers: Record<string, string | undefined>,
  serverId: string
): Promise<{ userId: string; isOwner: boolean; highestPosition: number }> {
  const userId = extractUserId(headers);

  const ownerCheck = await isServerOwner(serverId, userId);

  if (ownerCheck) {
    return { userId, isOwner: true, highestPosition: Infinity };
  }

  const { getUserHighestRolePosition } = await import("../utils/permission-helpers");
  const highestPosition = await getUserHighestRolePosition(serverId, userId);

  return { userId, isOwner: false, highestPosition };
}
