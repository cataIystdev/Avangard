/**
 * Redis Publisher для Voice Service
 *
 * Публикует события состояния голосовых каналов
 * (присоединение/отключение участников) в Redis Pub/Sub.
 *
 * WS Gateway подписан на каналы channel_events:* и автоматически
 * пересылает эти события подключённым клиентам.
 *
 * @module lib/redis
 */

import Redis from "ioredis";
import { config } from "../config";
import { ServerEventType, type VoiceStateUpdateData } from "@avangard/types";

/**
 * Префикс Redis-каналов для событий.
 */
const CHANNEL_EVENTS_PREFIX = "channel_events:";

/**
 * Redis-клиент для публикации событий.
 */
const redisPublisher = new Redis(config.redisUrl, {
  maxRetriesPerRequest: 3,
  retryStrategy(times: number): number | null {
    const delay = Math.min(times * 200, 3000);
    return delay;
  },
});

redisPublisher.on("connect", () => {
  console.log("Redis Publisher (Voice): подключение установлено");
});

redisPublisher.on("error", (error: Error) => {
  console.error("Redis Publisher (Voice): ошибка:", error.message);
});

/**
 * Публикует событие обновления состояния голосового канала в Redis.
 *
 * WS Gateway перехватит это сообщение через SUBSCRIBE
 * и перешлёт подключённым WebSocket-клиентам.
 *
 * @param data - Данные о состоянии участника голосового канала
 */
export async function publishVoiceStateUpdate(
  data: VoiceStateUpdateData
): Promise<void> {
  const redisChannel = `${CHANNEL_EVENTS_PREFIX}${data.channelId}`;

  const payload = JSON.stringify({
    type: ServerEventType.VOICE_STATE_UPDATE,
    data,
  });

  await redisPublisher.publish(redisChannel, payload);
}

export { redisPublisher };
