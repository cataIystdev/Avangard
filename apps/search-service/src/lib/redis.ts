/**
 * Redis Subscriber (Worker) для Search Service
 *
 * Отвечает за:
 * - Подписку на паттерн `channel_events:*`
 * - Прослушивание событий создания сообщений (MESSAGE_CREATE)
 * - Асинхронную индексацию новых сообщений в Elasticsearch
 *
 * @module lib/redis
 */

import Redis from "ioredis";
import { config } from "../config";
import { ServerEventType, type MessageCreateEventData } from "@avangard/types";
import { indexMessage } from "./elasticsearch";

/**
 * Экземпляр Redis для подписки (Subscriber).
 * В Redis каждое соединение может быть либо подписчиком, либо публикатором,
 * поэтому для sub мы используем отдельного клиента.
 */
export const redisSub = new Redis(config.redis.url);

redisSub.on("error", (err) => {
  console.error("❌ Ошибка подключения Redis Subscriber (Search):", err);
});

redisSub.on("connect", () => {
  console.log("Redis Subscriber (Search) успешно подключен");
});

/**
 * Инициализация воркера (подписчика).
 * Подписывается на все каналы событий.
 */
export function initRedisWorker() {
  console.log("🎧 Запуск Redis Worker'а для индексации сообщений...");
  
  // Подписываемся на события по паттерну
  redisSub.psubscribe("channel_events:*", (err, count) => {
    if (err) {
      console.error("❌ Ошибка при подписке на psubscribe:", err);
      return;
    }
    console.log(`✅ Worker успешно подписан на ${count} паттернов событий`);
  });

  redisSub.on("pmessage", async (pattern, channel, messageStr) => {
    try {
      const event = JSON.parse(messageStr);
      
      // Нас интересует только создание новых сообщений
      if (event.type === ServerEventType.MESSAGE_CREATE) {
        const msg = event.data as MessageCreateEventData;
        
        console.log(`📡 [Search Worker] Получено новое сообщение: ${msg.id} от ${msg.userId}`);
        
        // Индексация в Elasticsearch (без await для асинхронной обработки)
        indexMessage(msg as unknown as any).catch(err => {
          console.error(`❌ Ошибка воркера при индексации сообщения ${msg.id}:`, err);
        });
      }
    } catch (err) {
      console.error("❌ Ошибка при парсинге события Redis (Search Worker):", err);
    }
  });
}
