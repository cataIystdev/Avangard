/**
 * API клиент голосовых каналов
 *
 * Предоставляет функции для взаимодействия с Voice Service
 * через API Gateway. Основная функция -- получение LiveKit JWT-токена
 * для подключения к голосовой комнате.
 *
 * @module api/voice
 */

import api from "./axios";

/**
 * Ответ на запрос подключения к голосовому каналу.
 * Содержит LiveKit JWT-токен для WebRTC-соединения.
 */
interface JoinVoiceResponse {
  /** Признак успешности */
  success: boolean;
  /** Данные ответа */
  data?: {
    /** LiveKit JWT-токен для подключения к комнате */
    token: string;
  };
  /** Сообщение об ошибке */
  message?: string;
}

/**
 * Запрос на подключение к голосовому каналу.
 *
 * Отправляет POST на /voice/channels/:channelId/join.
 * При успехе возвращает LiveKit JWT-токен, который клиент
 * использует для подключения к WebRTC-комнате через LiveKitRoom.
 *
 * Авторизация: JWT из заголовка Authorization (axios interceptor).
 * API Gateway добавляет X-User-Id и проксирует на voice-service.
 *
 * @param channelId - UUID голосового канала
 * @returns LiveKit JWT-токен
 * @throws Error -- при отсутствии доступа или сетевой ошибке
 */
export async function joinVoiceChannel(channelId: string): Promise<string> {
  const { data } = await api.post<JoinVoiceResponse>(
    `/voice/channels/${channelId}/join`
  );

  if (!data.success || !data.data?.token) {
    throw new Error(data.message || "Не удалось подключиться к голосовому каналу");
  }

  return data.data.token;
}

/** Информация об участнике голосового канала (от backend) */
export interface VoiceChannelParticipant {
  identity: string;
  isMicEnabled: boolean;
  isScreenSharing: boolean;
  isDeafened: boolean;
}

interface ParticipantsResponse {
  success: boolean;
  data?: {
    participants: VoiceChannelParticipant[];
  };
}

/**
 * Получение списка участников голосового канала.
 *
 * @param channelId - UUID голосового канала
 * @returns Массив участников
 */
export async function getVoiceChannelParticipants(
  channelId: string
): Promise<VoiceChannelParticipant[]> {
  const { data } = await api.get<ParticipantsResponse>(
    `/voice/channels/${channelId}/participants`
  );

  if (!data.success || !data.data?.participants) {
    return [];
  }

  return data.data.participants;
}
