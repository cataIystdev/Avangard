/**
 * React Query хук для создания канала
 *
 * Мутация createChannel с автоматической инвалидацией
 * кэша деталей сервера при успехе.
 *
 * @module hooks/useCreateChannel
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createChannelApi } from "@/api/core.api";
import type { CreateChannelBody, Channel } from "@/types";

/**
 * Хук для создания нового канала на сервере.
 *
 * При успехе инвалидирует кэш ['server', serverId]
 * для обновления списка каналов.
 *
 * @param serverId - Идентификатор сервера
 * @param options - Коллбэки onSuccess и onError
 * @returns Объект useMutation
 */
export function useCreateChannel(
  serverId: string,
  options?: {
    onSuccess?: (channel: Channel) => void;
    onError?: (error: Error) => void;
  }
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: CreateChannelBody) => {
      const response = await createChannelApi(serverId, body);
      if (!response.success || !response.data) {
        throw new Error("Не удалось создать канал");
      }
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["server", serverId] });
      options?.onSuccess?.(data);
    },
    onError: (error: Error) => {
      options?.onError?.(error);
    },
  });
}
