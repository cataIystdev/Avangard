/**
 * Хук отправки сообщения
 *
 * Мутация для отправки текстового сообщения (с вложением) в канал.
 * Не инвалидирует кэш -- сообщение придёт через WebSocket
 * и будет добавлено в кэш React Query напрямую.
 *
 * @module hooks/useSendMessage
 */

import { useMutation } from "@tanstack/react-query";
import { sendMessageApi } from "@/api/messages.api";

/** Параметры отправки сообщения */
interface SendMessageParams {
  /** Текстовое содержимое */
  content: string;
  /** URL вложения (необязательный) */
  attachmentUrl?: string;
}

/**
 * Отправляет сообщение в указанный канал.
 *
 * @param channelId - Идентификатор канала
 * @returns Мутация с методом mutate({ content, attachmentUrl? })
 */
export function useSendMessage(channelId: string) {
  return useMutation({
    mutationFn: (params: SendMessageParams) =>
      sendMessageApi(channelId, params.content, params.attachmentUrl),
  });
}
