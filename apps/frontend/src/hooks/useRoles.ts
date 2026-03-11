/**
 * TanStack Query хуки для управления ролями и переопределениями
 *
 * Предоставляет реактивные хуки с кэшированием и мутациями
 * для CRUD операций с ролями и overwrites канала.
 *
 * @module hooks/useRoles
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchRoles,
  createRoleApi,
  updateRoleApi,
  deleteRoleApi,
  assignRoleApi,
  removeRoleApi,
  fetchOverwrites,
  upsertOverwriteApi,
  deleteOverwriteApi,
} from "@/api/roles.api";
import type { IRole, IOverwrite, CreateRoleBody, UpdateRoleBody, UpsertOverwriteBody } from "@/types";

/**
 * Хук для получения ролей сервера.
 *
 * Кэширует под ключом ['roles', serverId].
 *
 * @param serverId - Идентификатор сервера
 * @returns Массив ролей сервера
 */
export function useRoles(serverId: string | undefined) {
  return useQuery<IRole[]>({
    queryKey: ["roles", serverId],
    queryFn: async () => {
      const response = await fetchRoles(serverId!);
      if (!response.success || !response.data) {
        throw new Error("Не удалось загрузить роли");
      }
      return response.data;
    },
    enabled: !!serverId,
    staleTime: 30_000,
  });
}

/**
 * Мутация создания роли.
 * При успехе инвалидирует кэш ролей.
 */
export function useCreateRole(serverId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateRoleBody) => createRoleApi(serverId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles", serverId] });
    },
  });
}

/**
 * Мутация обновления роли.
 * При успехе инвалидирует кэш ролей.
 */
export function useUpdateRole(serverId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ roleId, data }: { roleId: string; data: UpdateRoleBody }) =>
      updateRoleApi(serverId, roleId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles", serverId] });
    },
  });
}

/**
 * Мутация удаления роли.
 * При успехе инвалидирует кэш ролей.
 */
export function useDeleteRole(serverId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (roleId: string) => deleteRoleApi(serverId, roleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles", serverId] });
    },
  });
}

/**
 * Мутация назначения роли участнику.
 * При успехе инвалидирует кэш участников.
 */
export function useAssignRole(serverId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, roleId }: { userId: string; roleId: string }) =>
      assignRoleApi(serverId, userId, roleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["server-members", serverId] });
      queryClient.invalidateQueries({ queryKey: ["roles", serverId] });
    },
  });
}

/**
 * Мутация снятия роли с участника.
 * При успехе инвалидирует кэш участников.
 */
export function useRemoveRole(serverId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, roleId }: { userId: string; roleId: string }) =>
      removeRoleApi(serverId, userId, roleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["server-members", serverId] });
      queryClient.invalidateQueries({ queryKey: ["roles", serverId] });
    },
  });
}

/**
 * Хук для получения переопределений прав канала.
 */
export function useOverwrites(channelId: string | undefined) {
  return useQuery<IOverwrite[]>({
    queryKey: ["overwrites", channelId],
    queryFn: async () => {
      const response = await fetchOverwrites(channelId!);
      if (!response.success || !response.data) {
        throw new Error("Не удалось загрузить переопределения");
      }
      return response.data;
    },
    enabled: !!channelId,
    staleTime: 30_000,
  });
}

/**
 * Мутация создания/обновления переопределения прав.
 */
export function useUpsertOverwrite(channelId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: UpsertOverwriteBody) =>
      upsertOverwriteApi(channelId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["overwrites", channelId] });
    },
  });
}

/**
 * Мутация удаления переопределения прав.
 */
export function useDeleteOverwrite(channelId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (subjectId: string) =>
      deleteOverwriteApi(channelId, subjectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["overwrites", channelId] });
    },
  });
}
