/**
 * Unit-тесты маршрутов голосовых каналов Voice Service
 *
 * Тестирует:
 * - Генерация токена для VOICE-канала с доступом (200)
 * - Отказ при TEXT-канале (400)
 * - Отказ без членства на сервере (403)
 * - Отказ без X-User-Id (403)
 * - Отказ при несуществующем канале (404)
 *
 * @module tests/voice
 */

import { describe, it, expect, mock, spyOn } from "bun:test";

/** Установка переменных окружения для тестов */
process.env.LIVEKIT_API_KEY = "devkey";
process.env.LIVEKIT_API_SECRET = "secret";
process.env.LIVEKIT_URL = "http://localhost:7880";
process.env.VOICE_SERVICE_PORT = "3007";
process.env.REDIS_URL = "redis://localhost:6380";
process.env.DATABASE_URL = "postgresql://avangard:test@localhost:5434/avangard_db";

/** Мокаем модуль доступа к каналам (чтобы не зависеть от реальной БД) */
const mockCheckAccess = mock();
mock.module("../src/services/channel-access", () => ({
  checkVoiceChannelAccess: mockCheckAccess,
}));

/** Мокаем генерацию токенов LiveKit */
mock.module("../src/lib/livekit", () => ({
  generateVoiceToken: mock().mockResolvedValue("mock-livekit-jwt-token"),
}));

/** Мокаем Redis publisher */
mock.module("../src/lib/redis", () => ({
  publishVoiceStateUpdate: mock().mockResolvedValue(undefined),
  redisPublisher: { on: mock(), quit: mock() },
}));

/** Мокаем подключение к БД */
mock.module("@avangard/db", () => ({
  db: {},
  channels: {},
  serverMembers: {},
  eq: mock(),
  and: mock(),
}));

import { Elysia } from "elysia";
import { voiceRoutes } from "../src/routes/voice.routes";

describe("Voice Service Routes", () => {
  const app = new Elysia().use(voiceRoutes);

  const validChannelId = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";
  const validUserId = "11111111-2222-3333-4444-555555555555";

  describe("POST /channels/:channelId/join", () => {
    it("должен вернуть 403 при отсутствии X-User-Id", async () => {
      const response = await app.handle(
        new Request(
          `http://localhost/channels/${validChannelId}/join`,
          { method: "POST" }
        )
      );

      expect(response.status).toBe(403);
      const body = await response.json();
      expect(body.success).toBe(false);
    });

    it("должен вернуть 400 при некорректном UUID канала", async () => {
      const response = await app.handle(
        new Request("http://localhost/channels/not-a-uuid/join", {
          method: "POST",
          headers: { "x-user-id": validUserId },
        })
      );

      expect(response.status).toBe(400);
      const body = await response.json();
      expect(body.success).toBe(false);
      expect(body.code).toBe("VALIDATION_ERROR");
    });

    it("должен вернуть 404 при несуществующем канале", async () => {
      mockCheckAccess.mockResolvedValueOnce({
        hasAccess: false,
        channel: null,
        reason: "NOT_FOUND",
      });

      const response = await app.handle(
        new Request(
          `http://localhost/channels/${validChannelId}/join`,
          {
            method: "POST",
            headers: { "x-user-id": validUserId },
          }
        )
      );

      expect(response.status).toBe(404);
      const body = await response.json();
      expect(body.success).toBe(false);
      expect(body.code).toBe("CHANNEL_NOT_FOUND");
    });

    it("должен вернуть 400 при TEXT-канале", async () => {
      mockCheckAccess.mockResolvedValueOnce({
        hasAccess: false,
        channel: {
          id: validChannelId,
          serverId: "server-1",
          type: "TEXT",
          name: "general",
        },
        reason: "INVALID_TYPE",
      });

      const response = await app.handle(
        new Request(
          `http://localhost/channels/${validChannelId}/join`,
          {
            method: "POST",
            headers: { "x-user-id": validUserId },
          }
        )
      );

      expect(response.status).toBe(400);
      const body = await response.json();
      expect(body.success).toBe(false);
      expect(body.code).toBe("INVALID_CHANNEL_TYPE");
    });

    it("должен вернуть 403 при отсутствии членства", async () => {
      mockCheckAccess.mockResolvedValueOnce({
        hasAccess: false,
        channel: {
          id: validChannelId,
          serverId: "server-1",
          type: "VOICE",
          name: "voice-1",
        },
        reason: "NO_MEMBERSHIP",
      });

      const response = await app.handle(
        new Request(
          `http://localhost/channels/${validChannelId}/join`,
          {
            method: "POST",
            headers: { "x-user-id": validUserId },
          }
        )
      );

      expect(response.status).toBe(403);
      const body = await response.json();
      expect(body.success).toBe(false);
      expect(body.code).toBe("FORBIDDEN");
    });

    it("должен вернуть 200 и токен для VOICE-канала с доступом", async () => {
      mockCheckAccess.mockResolvedValueOnce({
        hasAccess: true,
        channel: {
          id: validChannelId,
          serverId: "server-1",
          type: "VOICE",
          name: "voice-1",
        },
      });

      const response = await app.handle(
        new Request(
          `http://localhost/channels/${validChannelId}/join`,
          {
            method: "POST",
            headers: { "x-user-id": validUserId },
          }
        )
      );

      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body.success).toBe(true);
      expect(body.data.token).toBe("mock-livekit-jwt-token");
    });
  });
});
