/**
 * React Query хуки для работы с серверами
 *
 * Предоставляет хуки useServers и useServerDetails
 * для получения данных из core-service с кэшированием.
 *
 * @module hooks/useServers
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchServers, fetchServerDetails, renameChannelApi, updateServerApi } from "@/api/core.api";
import type { Server, ServerWithDetails } from "@/types";

/**
 * Хук для получения списка серверов текущего пользователя.
 *
 * Кэширует результат под ключом ['servers'].
 * Автоматически обновляется при инвалидации кэша.
 *
 * @returns Результат useQuery с массивом серверов
 */
export function useServers() {
  return useQuery<Server[]>({
    queryKey: ["servers"],
    queryFn: async () => {
      const response = await fetchServers();
      if (!response.success || !response.data) {
        throw new Error("Не удалось загрузить серверы");
      }
      return response.data;
    },
  });
}

/**
 * Хук для получения детальной информации о сервере.
 *
 * Кэширует результат под ключом ['server', serverId].
 * Запрос выполняется только если serverId определен.
 *
 * @param serverId - Идентификатор сервера (undefined отключает запрос)
 * @returns Результат useQuery с детальной информацией о сервере
 */
export function useServerDetails(serverId: string | undefined) {
  return useQuery<ServerWithDetails>({
    queryKey: ["server", serverId],
    queryFn: async () => {
      const response = await fetchServerDetails(serverId!);
      if (!response.success || !response.data) {
        throw new Error("Не удалось загрузить данные сервера");
      }
      return response.data;
    },
    enabled: !!serverId,
  });
}

/** Тип участника сервера */
interface MemberData {
  userId: string;
  username: string;
  role: string;
  avatarUrl?: string | null;
  profileThemeSvg?: string | null;
  roleIds?: string[];
}

/**
 * Хук для получения участников сервера.
 */
export function useServerMembers(serverId: string | undefined) {
  return useQuery<MemberData[]>({
    queryKey: ["server-members", serverId],
    queryFn: async () => {
      const { fetchServerMembers } = await import("@/api/core.api");
      const response = await fetchServerMembers(serverId!);
      if (!response.success || !response.data) {
        throw new Error("Не удалось загрузить участников");
      }
      return response.data;
    },
    enabled: !!serverId,
    staleTime: 5 * 60 * 1000, // 5 минут
  });
}

/**
 * Хук для переименования канала.
 */
export function useRenameChannel(serverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { channelId: string; name: string }) =>
      renameChannelApi(args.channelId, args.name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["server", serverId] });
    },
  });
}

/**
 * Хук для обновления информации о сервере.
 */
export function useUpdateServer(serverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => updateServerApi(serverId, name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["server", serverId] });
      qc.invalidateQueries({ queryKey: ["servers"] });
    },
  });
}
