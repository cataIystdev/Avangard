import { describe, it, expect, mock, spyOn } from "bun:test";
import { Elysia } from "elysia";
import { searchRoutes } from "../src/routes/search.routes";
import * as elasticsearch from "../src/lib/elasticsearch";

// Мокаем Elasticsearch функции
mock.module("../src/lib/elasticsearch", () => ({
  searchMessages: mock(async () => ({
    hits: [
      {
        id: "msg-123",
        channelId: "chan-123",
        userId: "user-123",
        content: "Hello world!",
        createdAt: new Date().toISOString(),
        highlights: ["Hello <em>world</em>!"],
      }
    ],
    total: 1
  })),
}));

// Частичный мок проверки прав БД (просто замокаем checkChannelAccess прямо в хендлере или пропустим для unit-теста)
// Для чистоты тестов Elysia мы отправим запрос с нужными заголовками

describe("Search Service Routes", () => {
  const app = new Elysia().use(searchRoutes);

  describe("GET /search/channels/:channelId", () => {
    it("should require X-User-Id header", async () => {
      const response = await app.handle(
        new Request("http://localhost/search/channels/123e4567-e89b-12d3-a456-426614174000?q=hello", {
          method: "GET",
        })
      );

      expect(response.status).toBe(403);
      const body = await response.json();
      expect(body.message).toBe("Отсутствует идентификатор пользователя");
    });

    it("should return 400 or 422 if channelId is not UUID", async () => {
      const response = await app.handle(
        new Request("http://localhost/search/channels/invalid-id?q=hello", {
          method: "GET",
          headers: {
            "x-user-id": "123e4567-e89b-12d3-a456-426614174000"
          }
        })
      );

      expect(response.status).toBe(400); // Elysia validation error custom handled (400)
    });
  });
});
