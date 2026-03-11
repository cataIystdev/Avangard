/**
 * Redis Subscriber для WebSocket Gateway
 *
 * Управляет Redis Pub/Sub подписками на каналы событий.
 * При получении сообщения из Redis пересылает его всем
 * подключённым WebSocket-клиентам, подписанным на соответствующий канал.
 *
 * Важно: Redis клиент в режиме SUBSCRIBE не может выполнять
 * другие команды, поэтому для подписки используется отдельный
 * экземпляр ioredis.
 *
 * @module lib/redis-subscriber
 */

import Redis from "ioredis";
import { config } from "../config";
import { getChannelConnections } from "./connection-manager";

/**
 * Префикс Redis-каналов для событий каналов (сообщения, набор текста).
 */
const CHANNEL_EVENTS_PREFIX = "channel_events:";

/**
 * Префикс Redis-каналов для событий серверов (доски, участники).
 */
const SERVER_EVENTS_PREFIX = "server_events:";

/**
 * Redis-клиент для подписки (subscriber).
 *
 * Отдельный экземпляр от publisher: в режиме SUBSCRIBE
 * клиент не может выполнять другие команды (SET, GET и т.д.).
 */
const redisSubscriber = new Redis(config.redisUrl, {
  maxRetriesPerRequest: null,
  retryStrategy(times: number): number | null {
    const delay = Math.min(times * 200, 3000);
    return delay;
  },
});

redisSubscriber.on("connect", () => {
  console.log("Redis Subscriber: подключение установлено");
});

redisSubscriber.on("error", (error: Error) => {
  console.error("Redis Subscriber: ошибка:", error.message);
});

/**
 * Множество активных Redis-подписок.
 *
 * Отслеживает, на какие Redis-каналы уже подписан subscriber,
 * чтобы избежать дублирования подписок.
 */
const activeSubscriptions = new Set<string>();

/**
 * Обработчик входящих сообщений из Redis.
 *
 * При получении сообщения извлекает channelId из имени Redis-канала
 * и рассылает payload всем подключённым WebSocket-клиентам этого канала.
 */
redisSubscriber.on("message", (redisChannel: string, message: string) => {
  if (redisChannel.startsWith(CHANNEL_EVENTS_PREFIX)) {
    const channelId = redisChannel.slice(CHANNEL_EVENTS_PREFIX.length);
    const connections = getChannelConnections(channelId);

    for (const ws of connections) {
      try {
        ws.send(message);
      } catch (error) {
        console.error(`Ошибка отправки WS-сообщения (conn: ${ws.id}):`, error);
      }
    }
  } else if (redisChannel.startsWith(SERVER_EVENTS_PREFIX)) {
    const serverId = redisChannel.slice(SERVER_EVENTS_PREFIX.length);
    
    // Динамический импорт, так как getServerConnections только что добавили
    import("./connection-manager").then(({ getServerConnections }) => {
      const connections = getServerConnections(serverId);

      for (const ws of connections) {
        try {
          ws.send(message);
        } catch (error) {
          console.error(`Ошибка отправки WS-сообщения (conn: ${ws.id}):`, error);
        }
      }
    });
  }
});

/**
 * Подписывает WS Gateway на Redis-канал событий.
 *
 * Вызывается при подключении пользователя, имеющего доступ к каналу.
 * Дублирование подписок предотвращается через activeSubscriptions.
 *
 * @param channelId - Идентификатор канала (UUID)
 */
export async function subscribeToRedisChannel(
  channelId: string
): Promise<void> {
  const redisChannel = `${CHANNEL_EVENTS_PREFIX}${channelId}`;

  if (activeSubscriptions.has(redisChannel)) {
    return;
  }

  await redisSubscriber.subscribe(redisChannel);
  activeSubscriptions.add(redisChannel);
}

/**
 * Отписывает WS Gateway от Redis-канала событий.
 *
 * Вызывается, когда последний пользователь с доступом к каналу
 * отключается от WebSocket-сервера.
 *
 * @param channelId - Идентификатор канала (UUID)
 */
export async function unsubscribeFromRedisChannel(
  channelId: string
): Promise<void> {
  const redisChannel = `${CHANNEL_EVENTS_PREFIX}${channelId}`;

  if (!activeSubscriptions.has(redisChannel)) {
    return;
  }

  await redisSubscriber.unsubscribe(redisChannel);
  activeSubscriptions.delete(redisChannel);
}

/**
 * Подписывает WS Gateway на множество Redis-каналов.
 *
 * @param channelIds - Массив идентификаторов каналов
 */
export async function subscribeToRedisChannels(
  channelIds: string[]
): Promise<void> {
  const newChannels = channelIds.filter(
    (id) => !activeSubscriptions.has(`${CHANNEL_EVENTS_PREFIX}${id}`)
  );

  if (newChannels.length === 0) {
    return;
  }

  const redisChannels = newChannels.map(
    (id) => `${CHANNEL_EVENTS_PREFIX}${id}`
  );
  await redisSubscriber.subscribe(...redisChannels);

  for (const rc of redisChannels) {
    activeSubscriptions.add(rc);
  }
}

/**
 * Подписывает WS Gateway на множество Redis-каналов для серверов.
 *
 * @param serverIds - Массив идентификаторов серверов
 */
export async function subscribeToServerRedisChannels(
  serverIds: string[]
): Promise<void> {
  const newChannels = serverIds.filter(
    (id) => !activeSubscriptions.has(`${SERVER_EVENTS_PREFIX}${id}`)
  );

  if (newChannels.length === 0) {
    return;
  }

  const redisChannels = newChannels.map(
    (id) => `${SERVER_EVENTS_PREFIX}${id}`
  );
  await redisSubscriber.subscribe(...redisChannels);

  for (const rc of redisChannels) {
    activeSubscriptions.add(rc);
  }
}
