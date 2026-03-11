/**
 * Обработчик WebSocket-событий
 *
 * Содержит логику обработки жизненного цикла WS-соединения:
 * подключение (с JWT-аутентификацией), обработка входящих событий
 * (TYPING_START/STOP) и отключение.
 *
 * При подключении:
 * 1. Валидация JWT из query parameter `token`
 * 2. Загрузка списка каналов пользователя через core-service
 * 3. Подписка на Redis-каналы для real-time доставки
 *
 * @module handlers/ws
 */

import { validateToken } from "../lib/jwt";
import { config } from "../config";
import {
  addConnection,
  removeConnection,
  subscribeToChannels,
  unsubscribeFromAllChannels,
  getConnectionCount,
  getChannelConnections,
  subscribeToServers,
  type WsConnection,
} from "../lib/connection-manager";
import {
  subscribeToRedisChannels,
  subscribeToServerRedisChannels,
} from "../lib/redis-subscriber";
import { ServerEventType, ClientEventType } from "@avangard/types";
import type { ClientToServerEvent } from "@avangard/types";

/**
 * Загружает список каналов, доступных пользователю.
 *
 * Обращается к core-service для получения серверов пользователя,
 * затем для каждого сервера загружает детали с каналами.
 *
 * @param userId - Идентификатор пользователя
 * @returns Объект с массивами channelIds и serverIds
 */
async function loadUserChannels(userId: string): Promise<{ channelIds: string[]; serverIds: string[] }> {
  try {
    /** Шаг 1: Получение списка серверов пользователя */
    const serversResponse = await fetch(`${config.coreServiceUrl}/servers`, {
      headers: { "X-User-Id": userId },
    });

    if (!serversResponse.ok) {
      console.error("Ошибка загрузки серверов:", serversResponse.status);
      return { channelIds: [], serverIds: [] };
    }

    const serversData = (await serversResponse.json()) as {
      success: boolean;
      data: Array<{ id: string }>;
    };

    if (!serversData.success || !serversData.data.length) {
      return { channelIds: [], serverIds: [] };
    }

    /** Шаг 2: Загрузка каналов для каждого сервера */
    const channelIds: string[] = [];

    for (const server of serversData.data) {
      const detailsResponse = await fetch(
        `${config.coreServiceUrl}/servers/${server.id}`,
        { headers: { "X-User-Id": userId } }
      );

      if (!detailsResponse.ok) {
        continue;
      }

      const details = (await detailsResponse.json()) as {
        success: boolean;
        data: { channels: Array<{ id: string }> };
      };

      if (details.success && details.data.channels) {
        for (const channel of details.data.channels) {
          channelIds.push(channel.id);
        }
      }
    }

    return { channelIds, serverIds: serversData.data.map(s => s.id) };
  } catch (error) {
    console.error("Ошибка загрузки каналов/серверов пользователя:", error);
    return { channelIds: [], serverIds: [] };
  }
}

/**
 * Обработчик открытия WebSocket-соединения.
 *
 * Алгоритм:
 * 1. Извлечение JWT из query parameter `token`
 * 2. Валидация токена
 * 3. Регистрация соединения в connection manager
 * 4. Загрузка каналов пользователя
 * 5. Подписка на Redis-каналы
 *
 * При невалидном токене -- закрытие с кодом 4001.
 *
 * @param ws - WebSocket-соединение (Elysia)
 */
export async function handleOpen(ws: any): Promise<void> {
  const token = ws.data.query?.token as string | undefined;

  if (!token) {
    ws.close(4001, "Токен не предоставлен");
    return;
  }

  /** Валидация JWT */
  const result = await validateToken(token);

  if (!result.valid || !result.userId) {
    ws.close(4001, result.error ?? "Не авторизован");
    return;
  }

  const userId = result.userId;

  /** Сохранение userId в данных соединения */
  ws.data.userId = userId;
  ws.data.username = result.username;

  /** Регистрация соединения */
  addConnection(userId, ws as WsConnection);

  /** Загрузка и подписка на каналы и серверы */
  const { channelIds, serverIds } = await loadUserChannels(userId);

  if (channelIds.length > 0) {
    subscribeToChannels(userId, channelIds);
    await subscribeToRedisChannels(channelIds);
  }

  if (serverIds.length > 0) {
    subscribeToServers(userId, serverIds);
    await subscribeToServerRedisChannels(serverIds);
  }

  console.log(
    `WS: подключён ${userId} (каналов: ${channelIds.length}, серверов: ${serverIds.length})`
  );
}

/**
 * Обработчик входящих WebSocket-сообщений.
 *
 * Обрабатывает события:
 * - TYPING_START: рассылает USER_TYPING всем подписчикам канала
 * - TYPING_STOP: рассылает USER_TYPING (stop) всем подписчикам канала
 *
 * @param ws - WebSocket-соединение
 * @param message - Входящее сообщение (JSON)
 */
export function handleMessage(ws: any, message: any): void {
  const userId = ws.data.userId as string | undefined;
  if (!userId) {
    return;
  }

  let event: ClientToServerEvent;

  try {
    event = typeof message === "string" ? JSON.parse(message) : message;
  } catch {
    return;
  }

  if (
    event.type === ClientEventType.TYPING_START ||
    event.type === ClientEventType.TYPING_STOP
  ) {
    const channelId = event.data?.channelId;
    if (!channelId) {
      return;
    }

    /** Рассылка TYPING-события всем подписчикам канала */
    const connections = getChannelConnections(channelId);
    const typingPayload = JSON.stringify({
      type: ServerEventType.USER_TYPING,
      data: { channelId, userId },
    });

    for (const conn of connections) {
      /** Не отправлять событие обратно инициатору */
      if (conn.data.userId !== userId) {
        try {
          conn.send(typingPayload);
        } catch {
          /** Игнорируем ошибки отправки */
        }
      }
    }
  }
}

/**
 * Обработчик закрытия WebSocket-соединения.
 *
 * Удаляет соединение из connection manager.
 * Если у пользователя не осталось соединений -- отписывает
 * от всех каналов.
 *
 * @param ws - WebSocket-соединение
 */
export function handleClose(ws: any): void {
  const userId = ws.data.userId as string | undefined;
  if (!userId) {
    return;
  }

  /** Удаление соединения */
  removeConnection(userId, ws as WsConnection);

  /** Отписка от каналов, если соединений больше нет */
  if (getConnectionCount(userId) === 0) {
    unsubscribeFromAllChannels(userId);
    console.log(`WS: отключён ${userId}`);
  }
}
