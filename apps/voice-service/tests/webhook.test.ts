/**
 * Unit-тесты обработки вебхуков LiveKit
 *
 * Тестирует:
 * - Правильный ответ при невалидной подписи
 * - Обработка события participant_joined
 * - Обработка события participant_left
 * - Пропуск событий без данных участника
 *
 * @module tests/webhook
 */

import { describe, it, expect, mock, beforeEach } from "bun:test";

/** Установка переменных окружения для тестов */
process.env.LIVEKIT_API_KEY = "devkey";
process.env.LIVEKIT_API_SECRET = "secret";
process.env.LIVEKIT_URL = "http://localhost:7880";
process.env.VOICE_SERVICE_PORT = "3007";
process.env.REDIS_URL = "redis://localhost:6380";
process.env.DATABASE_URL = "postgresql://avangard:test@localhost:5434/avangard_db";

/** Мокаем конфиг (чтобы не вызывать loadConfig при загрузке модулей) */
mock.module("../src/config", () => ({
  config: {
    port: 3007,
    redisUrl: "redis://localhost:6380",
    livekitApiKey: "devkey",
    livekitApiSecret: "secret",
    livekitUrl: "http://localhost:7880",
  },
}));

/** Мокаем Redis publisher */
const mockPublishVoiceState = mock();
mock.module("../src/lib/redis", () => ({
  publishVoiceStateUpdate: mockPublishVoiceState,
  redisPublisher: { on: mock(), quit: mock() },
}));

/** Мокаем WebhookReceiver через наш модуль-обертку */
const mockReceive = mock();
mock.module("../src/lib/webhook-receiver", () => ({
  webhookReceiver: {
    receive: mockReceive,
  },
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
import { webhookRoutes } from "../src/routes/webhook.routes";

describe("Webhook Routes", () => {
  const app = new Elysia().use(webhookRoutes);

  beforeEach(() => {
    mockReceive.mockReset();
    mockPublishVoiceState.mockReset();
    mockPublishVoiceState.mockResolvedValue(undefined);
  });

  it("должен вернуть 401 при невалидной подписи", async () => {
    mockReceive.mockRejectedValueOnce(new Error("Invalid signature"));

    const response = await app.handle(
      new Request("http://localhost/webhook/livekit", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "invalid-auth",
        },
        body: JSON.stringify({}),
      })
    );

    expect(response.status).toBe(401);
  });

  it("должен обработать participant_joined", async () => {
    mockReceive.mockResolvedValueOnce({
      event: "participant_joined",
      room: { name: "channel-uuid-123" },
      participant: { identity: "user-uuid-456" },
    });

    const response = await app.handle(
      new Request("http://localhost/webhook/livekit", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "valid-auth",
        },
        body: JSON.stringify({}),
      })
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);

    expect(mockPublishVoiceState).toHaveBeenCalledWith({
      channelId: "channel-uuid-123",
      userId: "user-uuid-456",
      state: "JOINED",
    });
  });

  it("должен обработать participant_left", async () => {
    mockReceive.mockResolvedValueOnce({
      event: "participant_left",
      room: { name: "channel-uuid-789" },
      participant: { identity: "user-uuid-012" },
    });

    const response = await app.handle(
      new Request("http://localhost/webhook/livekit", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "valid-auth",
        },
        body: JSON.stringify({}),
      })
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);

    expect(mockPublishVoiceState).toHaveBeenCalledWith({
      channelId: "channel-uuid-789",
      userId: "user-uuid-012",
      state: "LEFT",
    });
  });

  it("должен пропустить событие без данных участника", async () => {
    mockReceive.mockResolvedValueOnce({
      event: "room_started",
      room: null,
      participant: null,
    });

    const response = await app.handle(
      new Request("http://localhost/webhook/livekit", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "valid-auth",
        },
        body: JSON.stringify({}),
      })
    );

    expect(response.status).toBe(200);
    expect(mockPublishVoiceState).not.toHaveBeenCalled();
  });
});
