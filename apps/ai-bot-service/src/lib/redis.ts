/**
 * Клиенты Redis для пуша и подписки на события
 *
 * @module lib/redis
 */

import Redis from "ioredis";
import { config } from "../config";

export const redisPublisher = new Redis(config.redisUrl, {
  maxRetriesPerRequest: null,
});

export const redisSubscriber = new Redis(config.redisUrl, {
  maxRetriesPerRequest: null,
});

redisPublisher.on("error", (error: Error) => {
  console.error("Redis Publisher Error:", error.message);
});

redisSubscriber.on("error", (error: Error) => {
  console.error("Redis Subscriber Error:", error.message);
});
