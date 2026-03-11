/**
 * React Query хук для создания сервера
 *
 * Мутация createServer с автоматической инвалидацией
 * кэша списка серверов при успехе.
 *
 * @module hooks/useCreateServer
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createServerApi } from "@/api/core.api";
import type { CreateServerBody, ServerWithDetails } from "@/types";

/**
 * Хук для создания нового сервера.
 *
 * При успехе:
 * - Инвалидирует кэш ['servers'] для обновления списка
 * - Вызывает onSuccess callback (если передан)
 *
 * @param options - Коллбэки onSuccess и onError
 * @returns Объект useMutation
 */
export function useCreateServer(options?: {
  onSuccess?: (server: ServerWithDetails) => void;
  onError?: (error: Error) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: CreateServerBody) => {
      const response = await createServerApi(body);
      if (!response.success || !response.data) {
        throw new Error("Не удалось создать сервер");
      }
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["servers"] });
      options?.onSuccess?.(data);
    },
    onError: (error: Error) => {
      options?.onError?.(error);
    },
  });
}
