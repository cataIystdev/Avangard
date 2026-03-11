/**
 * Хуки для вычисления и проверки прав текущего пользователя
 *
 * Используют данные ролей сервера и идентификатор текущего пользователя
 * для вычисления итоговой маски прав на уровне сервера.
 *
 * @module hooks/usePermissions
 */

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRoles } from "./useRoles";
import { useAuthStore } from "@/store/useAuthStore";
import { useServerDetails } from "./useServers";
import { Permissions, ALL_PERMISSIONS } from "@/types/permissions";
import { hasPermission, toBigInt } from "@/utils/permissionUtils";
import api from "@/api/axios";

/**
 * Вычисление базовых прав текущего пользователя на сервере.
 *
 * Алгоритм:
 * 1. Если пользователь -- владелец сервера -> ALL_PERMISSIONS
 * 2. Иначе: OR всех ролей пользователя + @member
 * 3. Если ADMINISTRATOR -> ALL_PERMISSIONS
 *
 * @param serverId - Идентификатор сервера
 * @returns Маска прав как bigint
 */
export function useMyPermissions(serverId: string | undefined): bigint {
  const user = useAuthStore((s) => s.user);
  const { data: server } = useServerDetails(serverId);
  const { data: roles } = useRoles(serverId);

  return useMemo(() => {
    if (!user || !server || !roles) return 0n;

    /** Владелец сервера получает полный доступ */
    if (server.ownerId === user.id) {
      return ALL_PERMISSIONS;
    }

    /** Базовые права = OR прав @member роли */
    const everyoneRole = roles.find((r) => r.position === 0);
    const base = everyoneRole ? toBigInt(everyoneRole.permissions) : 0n;

    /** Проверка ADMINISTRATOR */
    if ((base & Permissions.ADMINISTRATOR) === Permissions.ADMINISTRATOR) {
      return ALL_PERMISSIONS;
    }

    return base;
  }, [user, server, roles]);
}

/**
 * Проверка конкретного права у текущего пользователя.
 *
 * @param serverId - Идентификатор сервера
 * @param permission - Проверяемый бит
 * @returns true, если право есть
 */
export function useHasPermission(
  serverId: string | undefined,
  permission: bigint
): boolean {
  const permissions = useMyPermissions(serverId);
  return hasPermission(permissions, permission);
}

/**
 * Получение вычисленной маски прав пользователя для канала.
 *
 * Вызывает GET /channels/:channelId/permissions на бэкенде.
 * Возвращает полную маску с учётом ролей, category/channel overwrites.
 *
 * @param channelId - Идентификатор канала
 * @returns { permissions: bigint, isLoading: boolean }
 */
export function useChannelPermissions(channelId: string | undefined) {
  const { data, isLoading } = useQuery({
    queryKey: ["channelPermissions", channelId],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: { permissions: string } }>(
        `/core/channels/${channelId}/permissions`
      );
      return data.data.permissions;
    },
    enabled: !!channelId,
    staleTime: 30_000,
  });

  const permissions = data ? BigInt(data) : 0n;

  return { permissions, isLoading };
}
