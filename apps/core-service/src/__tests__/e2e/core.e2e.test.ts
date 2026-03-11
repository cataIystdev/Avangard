/**
 * E2E тесты Core Service
 *
 * Полный интеграционный тест для серверов и каналов:
 * создание сервера, проверка дефолтной структуры,
 * получение списка и деталей, создание каналов, контроль доступа.
 *
 * Требует запущенных Docker-контейнеров (PostgreSQL + Redis).
 *
 * Перед запуском:
 * 1. `docker compose up -d`
 * 2. `bun run db:migrate`
 *
 * @module __tests__/e2e/core
 */

import { describe, expect, it, beforeAll, afterAll } from "bun:test";
import { db, users, servers, serverMembers, categories, channels, eq } from "@avangard/db";
import app from "../../index";

/**
 * Вспомогательная функция для выполнения HTTP-запросов к тестовому серверу.
 */
async function request(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> ?? {}),
  };

  return app.handle(
    new Request(`http://localhost${path}`, {
      ...options,
      headers,
    })
  );
}

/**
 * Вспомогательная функция для запросов с авторизацией (X-User-Id).
 */
async function authRequest(
  path: string,
  userId: string,
  options: RequestInit = {}
): Promise<Response> {
  return request(path, {
    ...options,
    headers: {
      "X-User-Id": userId,
      ...(options.headers as Record<string, string> ?? {}),
    },
  });
}

describe("E2E: Core Service", () => {
  /**
   * Реальные UUID пользователей, создаваемых в beforeAll.
   * Используются реальные записи в users, так как servers.owner_id
   * имеет FK-ограничение на users.id.
   */
  let testUserId: string;
  let otherUserId: string;

  /** Хранение данных между тестами */
  let createdServerId: string;
  let defaultCategoryId: string;

  /**
   * Подготовка: создание тестовых пользователей в БД.
   * Нужны реальные записи для FK-ограничений.
   */
  beforeAll(async () => {
    /** Создание основного тестового пользователя */
    const [user1] = await db
      .insert(users)
      .values({
        username: `test_core_user_${Date.now()}`,
        email: `core_test_${Date.now()}@test.com`,
        passwordHash: "fake-hash-for-testing",
      })
      .returning();
    testUserId = user1.id;

    /** Создание второго пользователя (для проверки доступа) */
    const [user2] = await db
      .insert(users)
      .values({
        username: `test_core_other_${Date.now()}`,
        email: `core_other_${Date.now()}@test.com`,
        passwordHash: "fake-hash-for-testing",
      })
      .returning();
    otherUserId = user2.id;
  });

  /**
   * Очистка: удаление тестовых данных после всех тестов.
   */
  afterAll(async () => {
    try {
      /** Каскадное удаление сервера удалит members, categories, channels */
      if (createdServerId) {
        await db.delete(servers).where(eq(servers.id, createdServerId));
      }
      /** Удаление тестовых пользователей */
      if (testUserId) {
        await db.delete(users).where(eq(users.id, testUserId));
      }
      if (otherUserId) {
        await db.delete(users).where(eq(users.id, otherUserId));
      }
    } catch {
      /** Игнорируем ошибки очистки */
    }
  });

  describe("GET /health", () => {
    it("должен вернуть статус ok (200)", async () => {
      const response = await request("/health", { method: "GET" });

      expect(response.status).toBe(200);

      const body = (await response.json()) as any;
      expect(body.status).toBe("ok");
      expect(body.service).toBe("core-service");
    });
  });

  describe("Запросы без X-User-Id", () => {
    it("должен вернуть 401 при отсутствии заголовка X-User-Id", async () => {
      const response = await request("/servers", { method: "GET" });

      expect(response.status).toBe(401);
    });
  });

  describe("POST /servers", () => {
    it("должен создать сервер с дефолтной структурой", async () => {
      const response = await authRequest("/servers", testUserId, {
        method: "POST",
        body: JSON.stringify({ name: "Тестовый сервер" }),
      });

      expect(response.status).toBe(200);

      const body = (await response.json()) as any;
      expect(body.success).toBe(true);
      expect(body.data.name).toBe("Тестовый сервер");
      expect(body.data.ownerId).toBe(testUserId);

      /** Проверка дефолтной категории */
      expect(body.data.categories).toHaveLength(1);
      expect(body.data.categories[0].name).toBe("General");

      /** Проверка дефолтных каналов */
      expect(body.data.channels).toHaveLength(2);
      const channelNames = body.data.channels.map((ch: any) => ch.name);
      expect(channelNames).toContain("general");
      expect(channelNames).toContain("Lounge");

      /** Проверка типов каналов */
      const textChannel = body.data.channels.find((ch: any) => ch.name === "general");
      const voiceChannel = body.data.channels.find((ch: any) => ch.name === "Lounge");
      expect(textChannel.type).toBe("TEXT");
      expect(voiceChannel.type).toBe("VOICE");

      /** Сохранение для последующих тестов */
      createdServerId = body.data.id;
      defaultCategoryId = body.data.categories[0].id;
    });
  });

  describe("GET /servers", () => {
    it("должен вернуть список серверов пользователя", async () => {
      const response = await authRequest("/servers", testUserId, {
        method: "GET",
      });

      expect(response.status).toBe(200);

      const body = (await response.json()) as any;
      expect(body.success).toBe(true);
      expect(body.data.length).toBeGreaterThanOrEqual(1);

      const ourServer = body.data.find((s: any) => s.id === createdServerId);
      expect(ourServer).toBeTruthy();
      expect(ourServer.name).toBe("Тестовый сервер");
    });

    it("должен вернуть пустой список для пользователя без серверов", async () => {
      const response = await authRequest("/servers", otherUserId, {
        method: "GET",
      });

      expect(response.status).toBe(200);

      const body = (await response.json()) as any;
      expect(body.success).toBe(true);
      expect(body.data).toHaveLength(0);
    });
  });

  describe("GET /servers/:serverId", () => {
    it("должен вернуть детали сервера для участника", async () => {
      const response = await authRequest(
        `/servers/${createdServerId}`,
        testUserId,
        { method: "GET" }
      );

      expect(response.status).toBe(200);

      const body = (await response.json()) as any;
      expect(body.success).toBe(true);
      expect(body.data.id).toBe(createdServerId);
      expect(body.data.categories).toHaveLength(1);
      expect(body.data.channels.length).toBeGreaterThanOrEqual(2);
    });

    it("должен вернуть 403 для не-участника сервера", async () => {
      const response = await authRequest(
        `/servers/${createdServerId}`,
        otherUserId,
        { method: "GET" }
      );

      expect(response.status).toBe(403);

      const body = (await response.json()) as any;
      expect(body.success).toBe(false);
      expect(body.code).toBe("NOT_A_MEMBER");
    });

    it("должен вернуть 404 для несуществующего сервера", async () => {
      const fakeId = "99999999-9999-9999-9999-999999999999";
      const response = await authRequest(
        `/servers/${fakeId}`,
        testUserId,
        { method: "GET" }
      );

      expect(response.status).toBe(404);

      const body = (await response.json()) as any;
      expect(body.success).toBe(false);
      expect(body.code).toBe("SERVER_NOT_FOUND");
    });
  });

  describe("POST /servers/:serverId/channels", () => {
    it("должен создать канал для OWNER (201)", async () => {
      const response = await authRequest(
        `/servers/${createdServerId}/channels`,
        testUserId,
        {
          method: "POST",
          body: JSON.stringify({
            name: "новый-канал",
            type: "TEXT",
            categoryId: defaultCategoryId,
          }),
        }
      );

      expect(response.status).toBe(201);

      const body = (await response.json()) as any;
      expect(body.success).toBe(true);
      expect(body.data.name).toBe("новый-канал");
      expect(body.data.type).toBe("TEXT");
      expect(body.data.categoryId).toBe(defaultCategoryId);
    });

    it("должен вернуть 403 для не-участника при создании канала", async () => {
      const response = await authRequest(
        `/servers/${createdServerId}/channels`,
        otherUserId,
        {
          method: "POST",
          body: JSON.stringify({
            name: "запрещённый-канал",
            type: "TEXT",
          }),
        }
      );

      expect(response.status).toBe(403);

      const body = (await response.json()) as any;
      expect(body.success).toBe(false);
    });
  });
});
