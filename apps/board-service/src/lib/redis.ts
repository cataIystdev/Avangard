/**
 * Redis-клиент для Board Service
 *
 * Публикует события обновления досок в Redis Pub/Sub.
 * WS Gateway подписывается на канал `server_events:<serverId>`
 * и рассылает обновления участникам сервера.
 *
 * @module lib/redis
 */

import Redis from "ioredis";
import { config } from "../config";
import type { BoardUpdateEventData } from "@avangard/types";
import { ServerEventType } from "@avangard/types";

/**
 * Redis-клиент для публикации событий обновления досок.
 */
export const redisPublisher = new Redis(config.redisUrl, {
  maxRetriesPerRequest: 3,
  retryStrategy(times: number): number | null {
    const delay = Math.min(times * 200, 3000);
    return delay;
  },
});

redisPublisher.on("connect", () => {
  console.log("Board Service Redis Publisher: подключение установлено");
});

redisPublisher.on("error", (error: Error) => {
  console.error("Board Service Redis Publisher: ошибка:", error.message);
});

/**
 * Префикс Redis-каналов для событий сервера.
 * WS Gateway подписывается на `server_events:*`.
 */
const SERVER_EVENTS_PREFIX = "server_events:";

/**
 * Публикует событие обновления доски в Redis.
 *
 * @param serverId - Идентификатор сервера (UUID)
 * @param eventData - Данные события (boardId, action, payload)
 */
export async function publishBoardUpdate(
  serverId: string,
  eventData: BoardUpdateEventData
): Promise<void> {
  const redisChannel = `${SERVER_EVENTS_PREFIX}${serverId}`;
  const payload = JSON.stringify({
    type: ServerEventType.BOARD_UPDATE,
    data: eventData,
  });

  await redisPublisher.publish(redisChannel, payload);
}
