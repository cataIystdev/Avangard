/**
 * Хук загрузки сообщений канала
 *
 * Использует useInfiniteQuery для бесконечной прокрутки истории.
 * Cursor-пагинация: последний id страницы передаётся как `before`.
 * Сообщения из ScyllaDB приходят в DESC порядке (новейшие первыми).
 *
 * @module hooks/useMessages
 */

import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchMessages } from "@/api/messages.api";
import type { Message } from "@/types";

/**
 * Загружает историю сообщений канала с бесконечной прокруткой.
 *
 * Данные возвращаются через `useInfiniteQuery`:
 * - Каждая страница: массив Message[] (до 50 штук, DESC порядок)
 * - nextPageParam: id последнего сообщения в странице
 * - Ключ кэша: ['messages', channelId]
 *
 * @param channelId - Идентификатор канала (undefined = запрос не выполняется)
 * @returns Результат useInfiniteQuery
 */
export function useMessages(channelId: string | undefined) {
  return useInfiniteQuery({
    queryKey: ["messages", channelId] as const,
    queryFn: async ({ pageParam }) => {
      const messages = await fetchMessages({
        channelId: channelId!,
        before: pageParam,
        limit: 50,
      });
      return messages;
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage: Message[]) => {
      /** Если страница неполная (< 50), больше данных нет */
      if (lastPage.length < 50) return undefined;
      /** Cursor: id самого старого сообщения на странице (последний элемент, т.к. DESC) */
      return lastPage[lastPage.length - 1]?.id;
    },
    enabled: !!channelId,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });
}
