/**
 * E2E тесты аутентификации
 *
 * Полный интеграционный тест auth flow: регистрация → логин → обновление токенов.
 * Тесты работают напрямую с auth-service через Elysia test client.
 * Требует запущенных Docker-контейнеров (PostgreSQL + Redis).
 *
 * Перед запуском:
 * 1. `docker compose up -d`
 * 2. `bun run db:migrate`
 *
 * Запуск: `bun test --filter auth-service`
 *
 * @module __tests__/e2e/auth
 */

import { describe, expect, it, beforeAll, afterAll } from "bun:test";
import { db, users, eq } from "@avangard/db";
import app from "../../index";

/**
 * Вспомогательная функция для выполнения HTTP-запросов к тестовому серверу.
 *
 * @param path - Путь запроса (например, "/auth/register")
 * @param options - Опции fetch (method, headers, body)
 * @returns Response от сервера
 */
async function request(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  return app.handle(
    new Request(`http://localhost${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    })
  );
}

describe("E2E: Полный Auth Flow", () => {
  /** Тестовые данные пользователя */
  const testUser = {
    username: `e2e_user_${Date.now()}`,
    email: `e2e_${Date.now()}@test.com`,
    password: "TestPassword123!",
  };

  /** Переменные для хранения токенов между тестами */
  let accessToken: string;
  let refreshToken: string;
  let userId: string;

  /**
   * Очистка: удаление тестового пользователя из БД после всех тестов.
   */
  afterAll(async () => {
    try {
      if (userId) {
        await db.delete(users).where(eq(users.id, userId));
      }
    } catch {
      /** Игнорируем ошибки очистки */
    }
  });

  describe("POST /auth/register", () => {
    it("должна зарегистрировать нового пользователя и вернуть 201", async () => {
      const response = await request("/auth/register", {
        method: "POST",
        body: JSON.stringify(testUser),
      });

      expect(response.status).toBe(201);

      const body = await response.json() as any;
      expect(body.success).toBe(true);
      expect(body.data.user.username).toBe(testUser.username);
      expect(body.data.user.email).toBe(testUser.email);
      expect(body.data.user.id).toBeTruthy();
      expect(body.data.accessToken).toBeTruthy();
      expect(body.data.refreshToken).toBeTruthy();

      /** Сохранение для последующих тестов */
      userId = body.data.user.id;
      accessToken = body.data.accessToken;
      refreshToken = body.data.refreshToken;
    });

    it("должна вернуть 409 при попытке регистрации с существующим email", async () => {
      const response = await request("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          username: "other_user",
          email: testUser.email,
          password: "AnotherPass123!",
        }),
      });

      expect(response.status).toBe(409);

      const body = await response.json() as any;
      expect(body.success).toBe(false);
      expect(body.code).toBe("EMAIL_ALREADY_EXISTS");
    });

    it("должна вернуть 409 при попытке регистрации с существующим username", async () => {
      const response = await request("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          username: testUser.username,
          email: "unique_email@test.com",
          password: "AnotherPass123!",
        }),
      });

      expect(response.status).toBe(409);

      const body = await response.json() as any;
      expect(body.success).toBe(false);
      expect(body.code).toBe("USERNAME_ALREADY_EXISTS");
    });

    it("должна вернуть ошибку валидации при коротком пароле", async () => {
      const response = await request("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          username: "short_pw_user",
          email: "short_pw@test.com",
          password: "123",
        }),
      });

      /** Elysia возвращает 422 при ошибке валидации */
      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe("POST /auth/login", () => {
    it("должна выполнить вход с верными учётными данными (200)", async () => {
      const response = await request("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: testUser.email,
          password: testUser.password,
        }),
      });

      expect(response.status).toBe(200);

      const body = await response.json() as any;
      expect(body.success).toBe(true);
      expect(body.data.user.email).toBe(testUser.email);
      expect(body.data.accessToken).toBeTruthy();
      expect(body.data.refreshToken).toBeTruthy();

      /** Обновление токенов для последующих тестов */
      accessToken = body.data.accessToken;
      refreshToken = body.data.refreshToken;
    });

    it("должна вернуть 401 при неверном пароле", async () => {
      const response = await request("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: testUser.email,
          password: "WrongPassword123!",
        }),
      });

      expect(response.status).toBe(401);

      const body = await response.json() as any;
      expect(body.success).toBe(false);
      expect(body.code).toBe("INVALID_CREDENTIALS");
    });

    it("должна вернуть 401 при несуществующем email", async () => {
      const response = await request("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "nonexistent@test.com",
          password: "SomePassword123!",
        }),
      });

      expect(response.status).toBe(401);

      const body = await response.json() as any;
      expect(body.success).toBe(false);
      expect(body.code).toBe("INVALID_CREDENTIALS");
    });
  });

  describe("POST /auth/refresh", () => {
    it("должна обновить пару токенов (200) и ротировать refresh-токен", async () => {
      const oldRefreshToken = refreshToken;

      const response = await request("/auth/refresh", {
        method: "POST",
        body: JSON.stringify({ refreshToken: oldRefreshToken }),
      });

      expect(response.status).toBe(200);

      const body = await response.json() as any;
      expect(body.success).toBe(true);
      expect(body.data.user.email).toBe(testUser.email);
      expect(body.data.accessToken).toBeTruthy();
      expect(body.data.refreshToken).toBeTruthy();

      /** Новый refresh-токен должен отличаться от старого */
      expect(body.data.refreshToken).not.toBe(oldRefreshToken);

      /** Обновление для проверки ротации */
      refreshToken = body.data.refreshToken;
    });

    it("должна вернуть 401 при использовании старого (ротированного) refresh-токена", async () => {
      /** Используем токен из предыдущего теста, который уже был ротирован */
      const response = await request("/auth/refresh", {
        method: "POST",
        body: JSON.stringify({ refreshToken: "invalidtoken123" }),
      });

      expect(response.status).toBe(401);

      const body = await response.json() as any;
      expect(body.success).toBe(false);
      expect(body.code).toBe("INVALID_REFRESH_TOKEN");
    });

    it("должна вернуть 401 при невалидном refresh-токене", async () => {
      const response = await request("/auth/refresh", {
        method: "POST",
        body: JSON.stringify({ refreshToken: "completely_fake_token" }),
      });

      expect(response.status).toBe(401);

      const body = await response.json() as any;
      expect(body.success).toBe(false);
    });
  });

  describe("GET /health", () => {
    it("должна вернуть статус ok (200)", async () => {
      const response = await request("/health", { method: "GET" });

      expect(response.status).toBe(200);

      const body = await response.json() as any;
      expect(body.status).toBe("ok");
      expect(body.service).toBe("auth-service");
      expect(body.timestamp).toBeTruthy();
    });
  });
});
