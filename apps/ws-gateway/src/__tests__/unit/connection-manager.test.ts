/**
 * Unit-тесты для Connection Manager
 *
 * Проверяют корректность работы in-memory менеджера соединений:
 * добавление/удаление соединений, подписки на каналы,
 * рассылка по channelId, статистика.
 *
 * @module tests/connection-manager
 */

import { describe, it, expect, beforeEach } from "bun:test";
import {
  addConnection,
  removeConnection,
  subscribeToChannels,
  unsubscribeFromAllChannels,
  getChannelConnections,
  getUserSubscribedChannels,
  isUserSubscribed,
  getConnectionCount,
  getStats,
  clearAll,
  type WsConnection,
} from "../../lib/connection-manager";

/**
 * Создаёт мок WebSocket-соединения.
 */
function createMockWs(id: string): WsConnection {
  return {
    id,
    send: () => {},
    close: () => {},
    data: {},
  };
}

describe("Connection Manager", () => {
  /**
   * Полная очистка состояния перед каждым тестом.
   */
  beforeEach(() => {
    clearAll();
  });

  describe("addConnection / removeConnection", () => {
    it("должен добавить соединение и увеличить счётчик", () => {
      const ws = createMockWs("ws-1");
      addConnection("user-1", ws);

      expect(getConnectionCount("user-1")).toBe(1);
    });

    it("должен поддерживать множество соединений одного пользователя", () => {
      const ws1 = createMockWs("ws-1");
      const ws2 = createMockWs("ws-2");

      addConnection("user-1", ws1);
      addConnection("user-1", ws2);

      expect(getConnectionCount("user-1")).toBe(2);
    });

    it("должен удалять соединение и уменьшать счётчик", () => {
      const ws = createMockWs("ws-1");
      addConnection("user-1", ws);
      removeConnection("user-1", ws);

      expect(getConnectionCount("user-1")).toBe(0);
    });

    it("должен корректно работать при удалении несуществующего соединения", () => {
      const ws = createMockWs("ws-1");
      removeConnection("user-1", ws);

      expect(getConnectionCount("user-1")).toBe(0);
    });
  });

  describe("subscribeToChannels / unsubscribeFromAllChannels", () => {
    it("должен подписать пользователя на каналы", () => {
      subscribeToChannels("user-1", ["ch-1", "ch-2"]);

      expect(isUserSubscribed("user-1", "ch-1")).toBe(true);
      expect(isUserSubscribed("user-1", "ch-2")).toBe(true);
      expect(isUserSubscribed("user-1", "ch-3")).toBe(false);
    });

    it("должен возвращать множество подписанных каналов", () => {
      subscribeToChannels("user-1", ["ch-1", "ch-2", "ch-3"]);

      const channels = getUserSubscribedChannels("user-1");
      expect(channels.size).toBe(3);
      expect(channels.has("ch-1")).toBe(true);
      expect(channels.has("ch-2")).toBe(true);
      expect(channels.has("ch-3")).toBe(true);
    });

    it("должен отписать пользователя от всех каналов", () => {
      subscribeToChannels("user-1", ["ch-1", "ch-2"]);
      unsubscribeFromAllChannels("user-1");

      expect(isUserSubscribed("user-1", "ch-1")).toBe(false);
      expect(isUserSubscribed("user-1", "ch-2")).toBe(false);
      expect(getUserSubscribedChannels("user-1").size).toBe(0);
    });
  });

  describe("getChannelConnections", () => {
    it("должен возвращать соединения подписчиков канала", () => {
      const ws1 = createMockWs("ws-1");
      const ws2 = createMockWs("ws-2");

      addConnection("user-1", ws1);
      addConnection("user-2", ws2);

      subscribeToChannels("user-1", ["ch-1"]);
      subscribeToChannels("user-2", ["ch-1"]);

      const connections = getChannelConnections("ch-1");
      expect(connections.length).toBe(2);
    });

    it("должен возвращать пустой массив для канала без подписчиков", () => {
      const connections = getChannelConnections("nonexistent-channel");
      expect(connections).toEqual([]);
    });

    it("должен возвращать все соединения пользователя с несколькими вкладками", () => {
      const ws1 = createMockWs("ws-1");
      const ws2 = createMockWs("ws-2");

      addConnection("user-1", ws1);
      addConnection("user-1", ws2);

      subscribeToChannels("user-1", ["ch-1"]);

      const connections = getChannelConnections("ch-1");
      expect(connections.length).toBe(2);
    });
  });

  describe("getStats", () => {
    it("должен возвращать корректную статистику", () => {
      const ws = createMockWs("ws-1");
      addConnection("user-1", ws);
      subscribeToChannels("user-1", ["ch-1", "ch-2"]);

      const stats = getStats();
      expect(stats.users).toBeGreaterThanOrEqual(1);
      expect(stats.channels).toBeGreaterThanOrEqual(2);
    });
  });
});
