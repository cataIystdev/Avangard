/**
 * Менеджер WebSocket-соединений
 *
 * Управляет маппингами между пользователями, соединениями и каналами.
 * Хранит данные в памяти (in-memory) для минимальной латентности.
 *
 * Структуры данных:
 * - userConnections: userId -> Set<ws> (множество соединений пользователя)
 * - channelSubscribers: channelId -> Set<userId> (подписчики канала)
 * - serverSubscribers: serverId -> Set<userId> (подписчики сервера)
 *
 * @module lib/connection-manager
 */

/**
 * Тип WebSocket-соединения.
 *
 * Использует минимальный интерфейс для совместимости с Elysia WS.
 */
export interface WsConnection {
  /** Уникальный идентификатор соединения */
  id: string;

  /** Отправка данных клиенту */
  send(data: string | object): void;

  /** Закрытие соединения */
  close(code?: number, reason?: string): void;

  /** Произвольные данные, привязанные к соединению */
  data: Record<string, unknown>;
}

/**
 * Маппинг userId -> множество WebSocket-соединений.
 *
 * Один пользователь может иметь несколько активных соединений
 * (разные вкладки, устройства).
 */
const userConnections = new Map<string, Set<WsConnection>>();

/**
 * Маппинг channelId -> множество userId подписчиков.
 *
 * Используется для определения, кому отправлять события канала.
 */
const channelSubscribers = new Map<string, Set<string>>();

/**
 * Маппинг serverId -> множество userId подписчиков.
 *
 * Используется для определения, кому отправлять события сервера.
 */
const serverSubscribers = new Map<string, Set<string>>();

/**
 * Маппинг userId -> множество channelId подписок.
 *
 * Обратный индекс для быстрой отписки при отключении пользователя.
 */
const userChannels = new Map<string, Set<string>>();

/**
 * Маппинг userId -> множество serverId подписок.
 */
const userServers = new Map<string, Set<string>>();

/**
 * Регистрирует новое WebSocket-соединение пользователя.
 *
 * @param userId - Идентификатор пользователя
 * @param ws - WebSocket-соединение
 */
export function addConnection(userId: string, ws: WsConnection): void {
  if (!userConnections.has(userId)) {
    userConnections.set(userId, new Set());
  }
  userConnections.get(userId)!.add(ws);
}

/**
 * Удаляет WebSocket-соединение пользователя.
 *
 * Если у пользователя не осталось соединений,
 * его запись удаляется из маппинга.
 *
 * @param userId - Идентификатор пользователя
 * @param ws - WebSocket-соединение
 */
export function removeConnection(userId: string, ws: WsConnection): void {
  const connections = userConnections.get(userId);
  if (connections) {
    connections.delete(ws);
    if (connections.size === 0) {
      userConnections.delete(userId);
    }
  }
}

/**
 * Подписывает пользователя на каналы.
 *
 * Добавляет userId в channelSubscribers для каждого канала
 * и обновляет обратный индекс userChannels.
 *
 * @param userId - Идентификатор пользователя
 * @param channelIds - Массив идентификаторов каналов
 */
export function subscribeToChannels(
  userId: string,
  channelIds: string[]
): void {
  if (!userChannels.has(userId)) {
    userChannels.set(userId, new Set());
  }

  for (const channelId of channelIds) {
    /** Добавление в channelSubscribers */
    if (!channelSubscribers.has(channelId)) {
      channelSubscribers.set(channelId, new Set());
    }
    channelSubscribers.get(channelId)!.add(userId);

    /** Обновление обратного индекса */
    userChannels.get(userId)!.add(channelId);
  }
}

/**
 * Подписывает пользователя на серверы.
 *
 * Добавляет userId в serverSubscribers для каждого сервера
 * и обновляет обратный индекс userServers.
 *
 * @param userId - Идентификатор пользователя
 * @param serverIds - Массив идентификаторов серверов
 */
export function subscribeToServers(
  userId: string,
  serverIds: string[]
): void {
  if (!userServers.has(userId)) {
    userServers.set(userId, new Set());
  }

  for (const serverId of serverIds) {
    if (!serverSubscribers.has(serverId)) {
      serverSubscribers.set(serverId, new Set());
    }
    serverSubscribers.get(serverId)!.add(userId);
    userServers.get(userId)!.add(serverId);
  }
}

/**
 * Отписывает пользователя от всех каналов.
 *
 * Используется при закрытии последнего соединения пользователя.
 *
 * @param userId - Идентификатор пользователя
 * @returns Множество channelId, от которых был отписан пользователь
 */
export function unsubscribeFromAllChannels(userId: string): Set<string> {
  const channels = userChannels.get(userId);
  if (!channels) {
    return new Set();
  }

  for (const channelId of channels) {
    const subscribers = channelSubscribers.get(channelId);
    if (subscribers) {
      subscribers.delete(userId);
      if (subscribers.size === 0) {
        channelSubscribers.delete(channelId);
      }
    }
  }

  userChannels.delete(userId);

  /** То же самое для серверов */
  const servers = userServers.get(userId);
  if (servers) {
    for (const serverId of servers) {
      const subs = serverSubscribers.get(serverId);
      if (subs) {
        subs.delete(userId);
        if (subs.size === 0) {
          serverSubscribers.delete(serverId);
        }
      }
    }
  }
  userServers.delete(userId);

  return channels;
}

/**
 * Возвращает все WebSocket-соединения подписчиков канала.
 *
 * Используется для рассылки событий (MESSAGE_CREATE, USER_TYPING)
 * всем подключённым клиентам, имеющим доступ к каналу.
 *
 * @param channelId - Идентификатор канала
 * @returns Массив WebSocket-соединений
 */
export function getChannelConnections(channelId: string): WsConnection[] {
  const subscribers = channelSubscribers.get(channelId);
  if (!subscribers) {
    return [];
  }

  const connections: WsConnection[] = [];
  for (const userId of subscribers) {
    const userWsSet = userConnections.get(userId);
    if (userWsSet) {
      for (const ws of userWsSet) {
        connections.push(ws);
      }
    }
  }

  return connections;
}

/**
 * Возвращает все WebSocket-соединения участников сервера.
 *
 * @param serverId - Идентификатор сервера
 * @returns Массив WebSocket-соединений
 */
export function getServerConnections(serverId: string): WsConnection[] {
  const subscribers = serverSubscribers.get(serverId);
  if (!subscribers) {
    return [];
  }

  const connections: WsConnection[] = [];
  for (const userId of subscribers) {
    const userWsSet = userConnections.get(userId);
    if (userWsSet) {
      for (const ws of userWsSet) {
        connections.push(ws);
      }
    }
  }

  return connections;
}

/**
 * Возвращает множество channelId, на которые подписан пользователь.
 *
 * @param userId - Идентификатор пользователя
 * @returns Множество channelId
 */
export function getUserSubscribedChannels(userId: string): Set<string> {
  return userChannels.get(userId) ?? new Set();
}

/**
 * Проверяет, подписан ли пользователь на канал.
 *
 * @param userId - Идентификатор пользователя
 * @param channelId - Идентификатор канала
 * @returns true, если пользователь подписан на канал
 */
export function isUserSubscribed(
  userId: string,
  channelId: string
): boolean {
  const channels = userChannels.get(userId);
  return channels?.has(channelId) ?? false;
}

/**
 * Возвращает количество активных соединений пользователя.
 *
 * @param userId - Идентификатор пользователя
 * @returns Количество соединений
 */
export function getConnectionCount(userId: string): number {
  return userConnections.get(userId)?.size ?? 0;
}

/**
 * Возвращает общую статистику соединений.
 */
export function getStats(): { users: number; channels: number } {
  return {
    users: userConnections.size,
    channels: channelSubscribers.size,
  };
}

/**
 * Полная очистка всех данных менеджера соединений.
 *
 * Используется в тестах для сброса глобального состояния
 * между тестовыми сценариями.
 */
export function clearAll(): void {
  userConnections.clear();
  channelSubscribers.clear();
  userChannels.clear();
  serverSubscribers.clear();
  userServers.clear();
}
