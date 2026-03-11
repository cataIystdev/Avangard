/**
 * Маршруты голосовых каналов
 *
 * Определяет REST API для подключения к голосовым каналам.
 * При успешной авторизации генерирует LiveKit JWT-токен,
 * который клиент использует для подключения к WebRTC-комнате.
 *
 * Права токена включают публикацию и подписку на медиапотоки
 * (аудио, видео, демонстрация экрана). Управление микрофоном
 * и камерой осуществляется на стороне клиента через LiveKit Client SDK.
 *
 * @module routes/voice
 */

import { Elysia, t } from "elysia";
import { HttpStatus, Permissions } from "@avangard/types";
import { generateVoiceToken, listRoomParticipants } from "../lib/livekit";
import { TrackSource } from "livekit-server-sdk";
import { checkVoiceChannelAccess } from "../services/channel-access";
import { verifyChannelPermission } from "../services/permission-check";
import {
  VoiceError,
  ForbiddenError,
  ChannelNotFoundError,
  InvalidChannelTypeError,
} from "../errors";

/**
 * Elysia-плагин маршрутов голосовых каналов.
 *
 * Обрабатывает запросы на подключение к голосовым каналам:
 * 1. Проверка заголовка X-User-Id (устанавливается API Gateway после JWT-валидации)
 * 2. Валидация формата channelId (UUID)
 * 3. Проверка доступа к каналу (тип VOICE + членство на сервере)
 * 4. Генерация LiveKit-токена с правами на публикацию и подписку
 */
export const voiceRoutes = new Elysia({ prefix: "/channels" })
  .onError(({ error, set }) => {
    if (error instanceof VoiceError) {
      set.status = error.statusCode;
      return {
        success: false,
        message: error.message,
        code: error.code,
      };
    }

    console.error("Необработанная ошибка Voice Service:", error);
    set.status = HttpStatus.INTERNAL_SERVER_ERROR;
    return {
      success: false,
      message: "Внутренняя ошибка сервера",
      code: "INTERNAL_ERROR",
    };
  })

  /**
   * POST /channels/:channelId/join
   *
   * Подключение к голосовому каналу.
   *
   * Генерирует LiveKit JWT-токен для подключения к WebRTC-комнате.
   * Токен содержит идентификатор комнаты (channelId), идентификатор
   * участника (userId) и права: roomJoin, canPublish, canSubscribe.
   *
   * Клиент использует полученный токен для подключения к LiveKit
   * через livekit-client SDK и может:
   * - Публиковать аудио/видео потоки
   * - Подписываться на потоки других участников
   * - Управлять микрофоном и камерой (на стороне клиента)
   * - Запускать демонстрацию экрана
   */
  .post(
    "/:channelId/join",
    async ({ params: { channelId }, headers, set }) => {
      const userId = headers["x-user-id"];

      if (!userId) {
        throw new ForbiddenError("Отсутствует идентификатор пользователя");
      }

      /** Валидация формата UUID */
      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(channelId)) {
        set.status = HttpStatus.BAD_REQUEST;
        return {
          success: false,
          message: "Некорректный формат ID канала",
          code: "VALIDATION_ERROR",
        };
      }

      /** Проверка доступа к голосовому каналу */
      const accessResult = await checkVoiceChannelAccess(channelId, userId);

      if (!accessResult.hasAccess) {
        switch (accessResult.reason) {
          case "NOT_FOUND":
            throw new ChannelNotFoundError();
          case "INVALID_TYPE":
            throw new InvalidChannelTypeError();
          case "NO_MEMBERSHIP":
            throw new ForbiddenError(
              "Нет доступа к серверу этого голосового канала"
            );
        }
      }

      /** Генерация токена LiveKit (RBAC: CONNECT проверен) */
      await verifyChannelPermission(channelId, userId, Permissions.CONNECT, "CONNECT");

      const token = await generateVoiceToken(channelId, userId);

      return {
        success: true,
        data: { token },
      };
    },
    {
      params: t.Object({
        channelId: t.String({ description: "ID голосового канала" }),
      }),
      detail: {
        summary: "Подключение к голосовому каналу",
        description:
          "Генерирует LiveKit-токен для подключения к WebRTC-комнате голосового канала. " +
          "Токен предоставляет права на публикацию аудио/видео и подписку на потоки участников.",
        tags: ["Voice"],
      },
    }
  )

  /**
   * GET /channels/:channelId/participants
   *
   * Получение списка участников голосового канала.
   * Использует LiveKit RoomServiceClient для запроса актуального состояния.
   */
  .get(
    "/:channelId/participants",
    async ({ params: { channelId }, headers, set }) => {
      const userId = headers["x-user-id"];
      if (!userId) {
        throw new ForbiddenError("Отсутствует идентификатор пользователя");
      }

      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(channelId)) {
        set.status = HttpStatus.BAD_REQUEST;
        return {
          success: false,
          message: "Некорректный формат ID канала",
          code: "VALIDATION_ERROR",
        };
      }

      try {
        const participants = await listRoomParticipants(channelId);
        return {
          success: true,
          data: {
            participants: participants.map((p) => {
              const hasMicTrack = p.tracks.some(
                (t) => t.source === TrackSource.MICROPHONE && !t.muted
              );
              const hasScreenShare = p.tracks.some(
                (t) => t.source === TrackSource.SCREEN_SHARE
              );

              /** Деафен статус из participant metadata */
              let isDeafened = false;
              try {
                if (p.metadata) {
                  const meta = JSON.parse(p.metadata);
                  isDeafened = meta.deafened === true;
                }
              } catch { /* ignore */ }

              return {
                identity: p.identity,
                isMicEnabled: hasMicTrack,
                isScreenSharing: hasScreenShare,
                isDeafened,
              };
            }),
          },
        };
      } catch {
        /** Room не существует (никто не подключен) */
        return {
          success: true,
          data: { participants: [] },
        };
      }
    },
    {
      params: t.Object({
        channelId: t.String({ description: "ID голосового канала" }),
      }),
      detail: {
        summary: "Список участников голосового канала",
        description: "Возвращает список участников, подключённых к голосовому каналу.",
        tags: ["Voice"],
      },
    }
  );
