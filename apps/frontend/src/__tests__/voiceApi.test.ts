/**
 * Тесты для voice.api
 *
 * Проверяет корректность работы API клиента голосовых каналов:
 * - Успешное получение токена
 * - Обработка ошибок от бэкенда
 * - Формирование запроса (URL, метод)
 *
 * @module __tests__/voiceApi
 */

import { describe, it, expect, beforeEach, vi } from "vitest";

/** Мок axios */
const mockPost = vi.fn();
vi.mock("@/api/axios", () => ({
  default: {
    post: (...args: unknown[]) => mockPost(...args),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
    defaults: { baseURL: "/api/v1" },
  },
}));

describe("voice.api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("joinVoiceChannel", () => {
    it("при успешном ответе возвращает токен", async () => {
      mockPost.mockResolvedValue({
        data: {
          success: true,
          data: { token: "livekit-jwt-token-123" },
        },
      });

      const { joinVoiceChannel } = await import("@/api/voice.api");
      const token = await joinVoiceChannel("channel-uuid-1");

      expect(token).toBe("livekit-jwt-token-123");
      expect(mockPost).toHaveBeenCalledWith("/voice/channels/channel-uuid-1/join");
    });

    it("при success:false выбрасывает ошибку с сообщением", async () => {
      mockPost.mockResolvedValue({
        data: {
          success: false,
          message: "Нет доступа к голосовому каналу",
        },
      });

      const { joinVoiceChannel } = await import("@/api/voice.api");
      await expect(joinVoiceChannel("channel-uuid-1")).rejects.toThrow(
        "Нет доступа к голосовому каналу"
      );
    });

    it("при отсутствии token выбрасывает ошибку", async () => {
      mockPost.mockResolvedValue({
        data: {
          success: true,
          data: {},
        },
      });

      const { joinVoiceChannel } = await import("@/api/voice.api");
      await expect(joinVoiceChannel("channel-uuid-1")).rejects.toThrow();
    });

    it("при сетевой ошибке выбрасывает ошибку", async () => {
      mockPost.mockRejectedValue(new Error("Network Error"));

      const { joinVoiceChannel } = await import("@/api/voice.api");
      await expect(joinVoiceChannel("channel-uuid-1")).rejects.toThrow("Network Error");
    });
  });
});
