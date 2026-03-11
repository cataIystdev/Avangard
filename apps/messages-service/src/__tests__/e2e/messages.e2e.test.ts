/**
 * E2E тесты для Messages Service
 *
 * Проверяют полный цикл работы с сообщениями:
 * отправка, получение истории, пагинация, проверка доступа.
 *
 * Тесты используют реальную ScyllaDB и PostgreSQL.
 * Перед запуском необходимо:
 * - PostgreSQL с таблицами (users, servers, server_members, channels)
 * - ScyllaDB с keyspace avangard_messages
 *
 * @module tests/e2e/messages
 */

import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { Elysia } from "elysia";
import { db, users, servers, serverMembers, channels, categories, eq } from "@avangard/db";
import { connectScylla, connectScyllaKeyspace, disconnectScylla, scyllaKeyspaceClient } from "../../lib/scylla";
import { initScyllaSchema } from "../../lib/init-schema";
import { messageRoutes } from "../../routes/message.routes";
import { MessageServiceError } from "../../errors";

/** Тестовые UUID */
const TEST_USER_ID = "e1111111-1111-1111-1111-111111111111";
const TEST_USER_ID_2 = "e2222222-2222-2222-2222-222222222222";

let testServerId: string;
let testChannelId: string;
let testCategoryId: string;

/** Тестовое Elysia-приложение */
const app = new Elysia()
  .onError(({ error, set }) => {
    if (error instanceof MessageServiceError) {
      set.status = error.statusCode;
      return {
        success: false,
        message: error.message,
        code: error.code,
      };
    }
    set.status = 500;
    return { success: false, message: "Внутренняя ошибка" };
  })
  .use(messageRoutes);

describe("E2E: Messages Service", () => {
  beforeAll(async () => {
    /** Инициализация ScyllaDB */
    await connectScylla();
    await initScyllaSchema();
    await connectScyllaKeyspace();

    /** Создание тестовых данных в PostgreSQL */
    const [user1] = await db
      .insert(users)
      .values({
        id: TEST_USER_ID,
        username: "msg_test_user_1",
        email: "msg_test1@test.com",
        passwordHash: "hash1",
      })
      .onConflictDoNothing()
      .returning();

    await db
      .insert(users)
      .values({
        id: TEST_USER_ID_2,
        username: "msg_test_user_2",
        email: "msg_test2@test.com",
        passwordHash: "hash2",
      })
      .onConflictDoNothing();

    /** Создание тестового сервера */
    const [server] = await db
      .insert(servers)
      .values({
        name: "Msg Test Server",
        ownerId: TEST_USER_ID,
      })
      .returning();
    testServerId = server.id;

    /** Добавление участника */
    await db.insert(serverMembers).values({
      userId: TEST_USER_ID,
      serverId: testServerId,
      role: "OWNER",
    });

    /** Создание категории */
    const [category] = await db
      .insert(categories)
      .values({
        serverId: testServerId,
        name: "Test Category",
        position: 0,
      })
      .returning();
    testCategoryId = category.id;

    /** Создание тестового канала */
    const [channel] = await db
      .insert(channels)
      .values({
        serverId: testServerId,
        categoryId: testCategoryId,
        name: "test-channel",
        type: "TEXT",
        position: 0,
      })
      .returning();
    testChannelId = channel.id;
  });

  afterAll(async () => {
    /** Очистка ScyllaDB */
    try {
      await scyllaKeyspaceClient.execute("TRUNCATE messages");
    } catch {
      /** Таблица может не существовать */
    }

    /** Очистка PostgreSQL (обратный порядок из-за FK) */
    if (testChannelId) {
      await db.delete(channels).where(eq(channels.serverId, testServerId));
    }
    if (testCategoryId) {
      await db.delete(categories).where(eq(categories.serverId, testServerId));
    }
    if (testServerId) {
      await db
        .delete(serverMembers)
        .where(eq(serverMembers.serverId, testServerId));
      await db.delete(servers).where(eq(servers.id, testServerId));
    }
    await db.delete(users).where(eq(users.id, TEST_USER_ID));
    await db.delete(users).where(eq(users.id, TEST_USER_ID_2));

    await disconnectScylla();
  });

  describe("POST /channels/:channelId/messages", () => {
    it("должен отправить сообщение и вернуть 201", async () => {
      const response = await app.handle(
        new Request(
          `http://localhost/channels/${testChannelId}/messages`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-User-Id": TEST_USER_ID,
            },
            body: JSON.stringify({ content: "Привет, мир!" }),
          }
        )
      );

      expect(response.status).toBe(201);

      const body = await response.json();
      expect(body.success).toBe(true);
      expect(body.data.content).toBe("Привет, мир!");
      expect(body.data.channelId).toBe(testChannelId);
      expect(body.data.userId).toBe(TEST_USER_ID);
      expect(body.data.id).toBeDefined();
      expect(body.data.createdAt).toBeDefined();
    });

    it("должен вернуть 403 для не-участника сервера", async () => {
      const response = await app.handle(
        new Request(
          `http://localhost/channels/${testChannelId}/messages`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-User-Id": TEST_USER_ID_2,
            },
            body: JSON.stringify({ content: "Нет доступа" }),
          }
        )
      );

      expect(response.status).toBe(403);
    });

    it("должен вернуть 401 без X-User-Id", async () => {
      const response = await app.handle(
        new Request(
          `http://localhost/channels/${testChannelId}/messages`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: "Без авторизации" }),
          }
        )
      );

      expect(response.status).toBe(401);
    });
  });

  describe("GET /channels/:channelId/messages", () => {
    it("должен вернуть историю сообщений", async () => {
      /** Предварительно отправляем несколько сообщений */
      for (let i = 0; i < 3; i++) {
        await app.handle(
          new Request(
            `http://localhost/channels/${testChannelId}/messages`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-User-Id": TEST_USER_ID,
              },
              body: JSON.stringify({ content: `Сообщение ${i + 1}` }),
            }
          )
        );
      }

      const response = await app.handle(
        new Request(
          `http://localhost/channels/${testChannelId}/messages`,
          {
            headers: { "X-User-Id": TEST_USER_ID },
          }
        )
      );

      expect(response.status).toBe(200);

      const body = await response.json();
      expect(body.success).toBe(true);
      expect(body.data.length).toBeGreaterThanOrEqual(3);
    });

    it("должен поддерживать limit", async () => {
      const response = await app.handle(
        new Request(
          `http://localhost/channels/${testChannelId}/messages?limit=2`,
          {
            headers: { "X-User-Id": TEST_USER_ID },
          }
        )
      );

      expect(response.status).toBe(200);

      const body = await response.json();
      expect(body.data.length).toBeLessThanOrEqual(2);
    });

    it("должен вернуть 403 для не-участника", async () => {
      const response = await app.handle(
        new Request(
          `http://localhost/channels/${testChannelId}/messages`,
          {
            headers: { "X-User-Id": TEST_USER_ID_2 },
          }
        )
      );

      expect(response.status).toBe(403);
    });
  });
});
