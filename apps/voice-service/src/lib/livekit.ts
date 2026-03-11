import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import { config } from "../config";

/** LiveKit RoomServiceClient для Server API запросов */
const roomService = new RoomServiceClient(
  config.livekitUrl,
  config.livekitApiKey,
  config.livekitApiSecret
);

/**
 * Генерирует JWT-токен для подключения к голосовому каналу LiveKit.
 *
 * @param roomName - Идентификатор комнаты (UUID голосового канала)
 * @param participantIdentity - Идентификатор участника (UUID пользователя)
 * @returns JWT-строка для подключения к LiveKit
 */
export async function generateVoiceToken(
  roomName: string,
  participantIdentity: string
): Promise<string> {
  const token = new AccessToken(
    config.livekitApiKey,
    config.livekitApiSecret,
    {
      identity: participantIdentity,
    }
  );

  token.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canSubscribe: true,
    canUpdateOwnMetadata: true,
  });

  return await token.toJwt();
}

/**
 * Получает список участников LiveKit комнаты.
 *
 * @param roomName - Имя комнаты (channelId)
 * @returns Массив объектов ParticipantInfo
 */
export async function listRoomParticipants(roomName: string) {
  return await roomService.listParticipants(roomName);
}
