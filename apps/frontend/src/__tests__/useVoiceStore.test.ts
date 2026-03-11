/**
 * Тесты для useVoiceStore
 *
 * Проверяет корректность работы стора голосового соединения:
 * - Начальное состояние
 * - Подключение и отключение
 * - Переключение микрофона и деафена
 * - Обработка ошибок подключения
 * - Обновление статуса соединения
 *
 * @module __tests__/useVoiceStore
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { useVoiceStore } from "@/store/useVoiceStore";

/** Мок voice.api.ts */
vi.mock("@/api/voice.api", () => ({
  joinVoiceChannel: vi.fn(),
}));

describe("useVoiceStore", () => {
  /** Сброс стора перед каждым тестом */
  beforeEach(() => {
    useVoiceStore.setState({
      activeChannelId: null,
      activeChannelName: null,
      activeServerId: null,
      token: null,
      connectionState: "disconnected",
      isMicMuted: false,
      isDeafened: false,
      error: null,
    });

    vi.clearAllMocks();
  });

  describe("начальное состояние", () => {
    it("все поля сброшены", () => {
      const state = useVoiceStore.getState();
      expect(state.activeChannelId).toBeNull();
      expect(state.activeChannelName).toBeNull();
      expect(state.activeServerId).toBeNull();
      expect(state.token).toBeNull();
      expect(state.connectionState).toBe("disconnected");
      expect(state.isMicMuted).toBe(false);
      expect(state.isDeafened).toBe(false);
      expect(state.error).toBeNull();
    });
  });

  describe("connect", () => {
    it("устанавливает channelId, name, serverId при подключении", async () => {
      const { joinVoiceChannel } = await import("@/api/voice.api");
      (joinVoiceChannel as ReturnType<typeof vi.fn>).mockResolvedValue("mock-token-123");

      await useVoiceStore.getState().connect("ch-1", "general", "srv-1");

      const state = useVoiceStore.getState();
      expect(state.activeChannelId).toBe("ch-1");
      expect(state.activeChannelName).toBe("general");
      expect(state.activeServerId).toBe("srv-1");
      expect(state.token).toBe("mock-token-123");
    });

    it("при ошибке подключения сбрасывает state и сохраняет error", async () => {
      const { joinVoiceChannel } = await import("@/api/voice.api");
      (joinVoiceChannel as ReturnType<typeof vi.fn>).mockRejectedValue(
        new Error("Нет доступа")
      );

      await useVoiceStore.getState().connect("ch-1", "general", "srv-1");

      const state = useVoiceStore.getState();
      expect(state.activeChannelId).toBeNull();
      expect(state.token).toBeNull();
      expect(state.connectionState).toBe("disconnected");
      expect(state.error).toBe("Нет доступа");
    });

    it("игнорирует повторное подключение к тому же каналу", async () => {
      const { joinVoiceChannel } = await import("@/api/voice.api");
      (joinVoiceChannel as ReturnType<typeof vi.fn>).mockResolvedValue("token-1");

      /** Первое подключение */
      await useVoiceStore.getState().connect("ch-1", "general", "srv-1");

      /** Повторный вызов с тем же channelId */
      await useVoiceStore.getState().connect("ch-1", "general", "srv-1");

      /** joinVoiceChannel вызван только один раз */
      expect(joinVoiceChannel).toHaveBeenCalledTimes(1);
    });
  });

  describe("disconnect", () => {
    it("сбрасывает все поля при отключении", async () => {
      /** Имитация подключенного состояния */
      useVoiceStore.setState({
        activeChannelId: "ch-1",
        activeChannelName: "general",
        activeServerId: "srv-1",
        token: "some-token",
        connectionState: "connected",
        isMicMuted: true,
        isDeafened: true,
      });

      useVoiceStore.getState().disconnect();

      const state = useVoiceStore.getState();
      expect(state.activeChannelId).toBeNull();
      expect(state.activeChannelName).toBeNull();
      expect(state.activeServerId).toBeNull();
      expect(state.token).toBeNull();
      expect(state.connectionState).toBe("disconnected");
      expect(state.isMicMuted).toBe(false);
      expect(state.isDeafened).toBe(false);
    });
  });

  describe("setConnectionState", () => {
    it("обновляет статус соединения", () => {
      useVoiceStore.getState().setConnectionState("connecting");
      expect(useVoiceStore.getState().connectionState).toBe("connecting");

      useVoiceStore.getState().setConnectionState("connected");
      expect(useVoiceStore.getState().connectionState).toBe("connected");

      useVoiceStore.getState().setConnectionState("disconnected");
      expect(useVoiceStore.getState().connectionState).toBe("disconnected");
    });
  });

  describe("toggleMic", () => {
    it("переключает isMicMuted false -> true -> false", () => {
      expect(useVoiceStore.getState().isMicMuted).toBe(false);

      useVoiceStore.getState().toggleMic();
      expect(useVoiceStore.getState().isMicMuted).toBe(true);

      useVoiceStore.getState().toggleMic();
      expect(useVoiceStore.getState().isMicMuted).toBe(false);
    });
  });

  describe("toggleDeafen", () => {
    it("переключает isDeafened false -> true -> false", () => {
      expect(useVoiceStore.getState().isDeafened).toBe(false);

      useVoiceStore.getState().toggleDeafen();
      expect(useVoiceStore.getState().isDeafened).toBe(true);

      useVoiceStore.getState().toggleDeafen();
      expect(useVoiceStore.getState().isDeafened).toBe(false);
    });
  });
});
