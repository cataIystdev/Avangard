/**
 * API клиент для управления ролями и переопределениями прав
 *
 * Функции для запросов к core-service через API Gateway.
 * Маршруты: /core/servers/:serverId/roles, /core/channels/:channelId/overwrites.
 *
 * Битовые маски (permissions, allow, deny) передаются как string.
 *
 * @module api/roles
 */

import api from "./axios";
import type {
  ApiResponse,
  IRole,
  IOverwrite,
  CreateRoleBody,
  UpdateRoleBody,
  UpsertOverwriteBody,
} from "@/types";

/**
 * Получение всех ролей сервера.
 *
 * @param serverId - Идентификатор сервера
 * @returns Массив ролей, отсортированных по position
 */
export async function fetchRoles(
  serverId: string
): Promise<ApiResponse<IRole[]>> {
  const { data } = await api.get<ApiResponse<IRole[]>>(
    `/core/servers/${serverId}/roles`
  );
  return data;
}

/**
 * Создание новой роли на сервере.
 *
 * @param serverId - Идентификатор сервера
 * @param body - Данные роли (name, color, permissions, isHoisted)
 * @returns Созданная роль
 */
export async function createRoleApi(
  serverId: string,
  body: CreateRoleBody
): Promise<ApiResponse<IRole>> {
  const { data } = await api.post<ApiResponse<IRole>>(
    `/core/servers/${serverId}/roles`,
    body
  );
  return data;
}

/**
 * Обновление роли на сервере.
 *
 * @param serverId - Идентификатор сервера
 * @param roleId - Идентификатор роли
 * @param body - Обновляемые поля
 * @returns Обновленная роль
 */
export async function updateRoleApi(
  serverId: string,
  roleId: string,
  body: UpdateRoleBody
): Promise<ApiResponse<IRole>> {
  const { data } = await api.patch<ApiResponse<IRole>>(
    `/core/servers/${serverId}/roles/${roleId}`,
    body
  );
  return data;
}

/**
 * Удаление роли с сервера.
 *
 * @param serverId - Идентификатор сервера
 * @param roleId - Идентификатор роли
 */
export async function deleteRoleApi(
  serverId: string,
  roleId: string
): Promise<ApiResponse<{ message: string }>> {
  const { data } = await api.delete<ApiResponse<{ message: string }>>(
    `/core/servers/${serverId}/roles/${roleId}`
  );
  return data;
}

/**
 * Назначение роли участнику сервера.
 *
 * @param serverId - Идентификатор сервера
 * @param userId - Идентификатор пользователя
 * @param roleId - Идентификатор роли
 */
export async function assignRoleApi(
  serverId: string,
  userId: string,
  roleId: string
): Promise<ApiResponse<{ message: string }>> {
  const { data } = await api.put<ApiResponse<{ message: string }>>(
    `/core/servers/${serverId}/members/${userId}/roles/${roleId}`
  );
  return data;
}

/**
 * Снятие роли с участника сервера.
 *
 * @param serverId - Идентификатор сервера
 * @param userId - Идентификатор пользователя
 * @param roleId - Идентификатор роли
 */
export async function removeRoleApi(
  serverId: string,
  userId: string,
  roleId: string
): Promise<ApiResponse<{ message: string }>> {
  const { data } = await api.delete<ApiResponse<{ message: string }>>(
    `/core/servers/${serverId}/members/${userId}/roles/${roleId}`
  );
  return data;
}

/**
 * Получение переопределений прав для канала.
 *
 * @param channelId - Идентификатор канала
 * @returns Массив переопределений
 */
export async function fetchOverwrites(
  channelId: string
): Promise<ApiResponse<IOverwrite[]>> {
  const { data } = await api.get<ApiResponse<IOverwrite[]>>(
    `/core/channels/${channelId}/overwrites`
  );
  return data;
}

/**
 * Создание или обновление переопределения прав для канала.
 *
 * @param channelId - Идентификатор канала
 * @param body - Данные переопределения
 * @returns Созданное/обновленное переопределение
 */
export async function upsertOverwriteApi(
  channelId: string,
  body: UpsertOverwriteBody
): Promise<ApiResponse<IOverwrite>> {
  const { data } = await api.put<ApiResponse<IOverwrite>>(
    `/core/channels/${channelId}/overwrites`,
    body
  );
  return data;
}

/**
 * Удаление переопределения прав для канала.
 *
 * @param channelId - Идентификатор канала
 * @param subjectId - Идентификатор субъекта (роли или пользователя)
 */
export async function deleteOverwriteApi(
  channelId: string,
  subjectId: string
): Promise<ApiResponse<{ message: string }>> {
  const { data } = await api.delete<ApiResponse<{ message: string }>>(
    `/core/channels/${channelId}/overwrites/${subjectId}`
  );
  return data;
}
