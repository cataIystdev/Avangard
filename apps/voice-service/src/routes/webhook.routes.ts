/**
 * Маршрут обработки вебхуков LiveKit
 *
 * LiveKit Server отправляет HTTP-запросы при изменении состояния
 * участников комнат (присоединение, отключение).
 *
 * Вебхуки подписываются с помощью LIVEKIT_API_SECRET, валидация
 * подписи выполняется через WebhookReceiver из livekit-server-sdk.
 *
 * При получении событий participant_joined и participant_left
 * публикуется VOICE_STATE_UPDATE в Redis Pub/Sub, который
 * WS Gateway пересылает подключённым WebSocket-клиентам.
 *
 * @module routes/webhook
 */

import { Elysia } from "elysia";
import { VoiceState } from "@avangard/types";
import { webhookReceiver } from "../lib/webhook-receiver";
import { publishVoiceStateUpdate } from "../lib/redis";

/**
 * Elysia-плагин обработки вебхуков LiveKit.
 *
 * LiveKit отправляет POST-запросы на этот эндпоинт при:
 * - participant_joined -- участник присоединился к комнате
 * - participant_left -- участник покинул комнату
 *
 * API Gateway проксирует эти запросы без JWT-проверки,
 * так как авторизация выполняется через подпись LiveKit.
 */
export const webhookRoutes = new Elysia({ prefix: "/webhook" }).post(
  "/livekit",
  async ({ request }) => {
    /** Получение сырого тела запроса для валидации подписи */
    const body = await request.clone().text();
    const authHeader = request.headers.get("authorization") ?? "";

    let event;
    try {
      /** Валидация подписи и парсинг события */
      event = await webhookReceiver.receive(body, authHeader);
    } catch (error) {
      console.error("Ошибка валидации вебхука LiveKit:", error);
      return new Response(
        JSON.stringify({ success: false, message: "Невалидная подпись" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    /** Извлечение данных события */
    const eventType = event.event;
    const participant = event.participant;
    const room = event.room;

    if (!participant || !room) {
      return { success: true, message: "Событие пропущено (нет данных)" };
    }

    const channelId = room.name;
    const userId = participant.identity;

    /** Обработка событий присоединения и отключения */
    if (eventType === "participant_joined") {
      console.log(
        `Участник ${userId} присоединился к каналу ${channelId}`
      );

      await publishVoiceStateUpdate({
        channelId,
        userId,
        state: VoiceState.JOINED,
      });
    } else if (eventType === "participant_left") {
      console.log(
        `Участник ${userId} покинул канал ${channelId}`
      );

      await publishVoiceStateUpdate({
        channelId,
        userId,
        state: VoiceState.LEFT,
      });
    }

    return { success: true };
  },
  {
    detail: {
      summary: "Вебхук LiveKit",
      description:
        "Принимает события от LiveKit Server (participant_joined, participant_left). " +
        "Авторизация через подпись LiveKit, не через JWT Avangard.",
      tags: ["Voice", "Webhook"],
    },
  }
);
