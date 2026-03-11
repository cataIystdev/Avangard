/**
 * Redis-клиент для Messages Service
 *
 * Предоставляет клиент для публикации событий через Redis Pub/Sub.
 * Messages-service выступает как publisher: при сохранении нового
 * сообщения публикует событие в канал `channel_events:<channelId>`.
 *
 * WebSocket Gateway подписывается на эти каналы и пересылает
 * события подключённым клиентам.
 *
 * @module lib/redis
 */

import Redis from "ioredis";
import { config } from "../config";
import type { ServerToClientEvent } from "@avangard/types";

/**
 * Redis-клиент для публикации событий.
 *
 * Используется исключительно для PUBLISH-команд.
 * Подключение создаётся при импорте модуля.
 */
export const redisPublisher = new Redis(config.redisUrl, {
  maxRetriesPerRequest: 3,
  retryStrategy(times: number): number | null {
    const delay = Math.min(times * 200, 3000);
    return delay;
  },
});

redisPublisher.on("connect", () => {
  console.log("Redis Publisher: подключение установлено");
});

redisPublisher.on("error", (error: Error) => {
  console.error("Redis Publisher: ошибка:", error.message);
});

/**
 * Префикс Redis-каналов для событий каналов.
 *
 * Формат: `channel_events:<channelId>`.
 * WS Gateway подписывается на эти каналы для пересылки событий.
 */
const CHANNEL_EVENTS_PREFIX = "channel_events:";

/**
 * Публикует событие в Redis-канал.
 *
 * Сериализует payload в JSON и публикует в канал
 * `channel_events:<channelId>`. WS Gateway получит это событие
 * через Redis SUBSCRIBE и перешлёт подключённым клиентам.
 *
 * @param channelId - Идентификатор канала (UUID)
 * @param event - Событие для публикации (MESSAGE_CREATE и т.д.)
 */
export async function publishChannelEvent(
  channelId: string,
  event: ServerToClientEvent
): Promise<void> {
  const redisChannel = `${CHANNEL_EVENTS_PREFIX}${channelId}`;
  const payload = JSON.stringify(event);

  await redisPublisher.publish(redisChannel, payload);
}
