/**
 * Unit-тесты для Zustand стора аутентификации
 *
 * Проверяет корректность работы действий login, register,
 * logout и checkAuth, а также обработку серверных ошибок.
 *
 * @module __tests__/useAuthStore.test
 */

import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { useAuthStore } from "@/store/useAuthStore";

/**
 * Мок модуля api/auth.api для изоляции тестов стора
 * от реальных HTTP-запросов.
 */
vi.mock("@/api/auth.api", () => ({
  loginApi: vi.fn(),
  registerApi: vi.fn(),
  refreshApi: vi.fn(),
}));

/**
 * Мок модуля api/axios для перехвата вызовов
 * setAccessToken, setRefreshToken, clearTokens, refreshTokens и т.д.
 */
vi.mock("@/api/axios", () => ({
  default: {},
  setAccessToken: vi.fn(),
  setRefreshToken: vi.fn(),
  getRefreshToken: vi.fn(),
  clearTokens: vi.fn(),
  getAccessToken: vi.fn(),
  refreshTokens: vi.fn(),
}));

import { loginApi, registerApi } from "@/api/auth.api";
import { getRefreshToken, clearTokens, refreshTokens } from "@/api/axios";

/** Тестовый пользователь */
const mockUser = {
  id: "test-uuid",
  username: "testuser",
  email: "test@example.com",
  avatarUrl: null,
  profileThemeSvg: null,
  createdAt: "2026-01-01T00:00:00Z",
};

/** Тестовые токены */
const mockAuthData = {
  user: mockUser,
  accessToken: "mock-access-token",
  refreshToken: "mock-refresh-token",
};

describe("useAuthStore", () => {
  /** Сброс состояния стора перед каждым тестом */
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    });
    vi.clearAllMocks();
  });

  describe("login", () => {
    it("должен успешно авторизовать пользователя", async () => {
      (loginApi as Mock).mockResolvedValue({
        success: true,
        data: mockAuthData,
      });

      await useAuthStore.getState().login({
        email: "test@example.com",
        password: "password123",
      });

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(true);
      expect(state.user).toEqual(mockUser);
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
    });

    it("должен установить ошибку при неудачном логине", async () => {
      (loginApi as Mock).mockRejectedValue({
        response: {
          data: {
            message: "Неверный email или пароль",
          },
        },
      });

      await useAuthStore.getState().login({
        email: "wrong@example.com",
        password: "wrongpassword",
      });

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(false);
      expect(state.user).toBeNull();
      expect(state.error).toBe("Неверный email или пароль");
    });
  });

  describe("register", () => {
    it("должен успешно зарегистрировать пользователя", async () => {
      (registerApi as Mock).mockResolvedValue({
        success: true,
        data: mockAuthData,
      });

      await useAuthStore.getState().register({
        username: "testuser",
        email: "test@example.com",
        password: "password123",
      });

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(true);
      expect(state.user).toEqual(mockUser);
      expect(state.error).toBeNull();
    });

    it("должен отобразить ошибку при занятом email", async () => {
      (registerApi as Mock).mockRejectedValue({
        response: {
          data: {
            message: "Пользователь с таким email уже существует",
          },
        },
      });

      await useAuthStore.getState().register({
        username: "testuser",
        email: "existing@example.com",
        password: "password123",
      });

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(false);
      expect(state.error).toBe(
        "Пользователь с таким email уже существует"
      );
    });
  });

  describe("logout", () => {
    it("должен очистить состояние и токены", () => {
      useAuthStore.setState({
        user: mockUser,
        isAuthenticated: true,
      });

      useAuthStore.getState().logout();

      const state = useAuthStore.getState();
      expect(state.user).toBeNull();
      expect(state.isAuthenticated).toBe(false);
      expect(clearTokens).toHaveBeenCalled();
    });
  });

  describe("checkAuth", () => {
    it("должен восстановить сессию при наличии refreshToken", async () => {
      (getRefreshToken as Mock).mockReturnValue("existing-refresh-token");
      (refreshTokens as Mock).mockResolvedValue(mockAuthData);

      await useAuthStore.getState().checkAuth();

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(true);
      expect(state.user).toEqual(mockUser);
      expect(state.isLoading).toBe(false);
    });

    it("должен установить isAuthenticated=false без refreshToken", async () => {
      (getRefreshToken as Mock).mockReturnValue(null);

      await useAuthStore.getState().checkAuth();

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(false);
      expect(state.isLoading).toBe(false);
    });

    it("должен очистить токены при ошибке refresh", async () => {
      (getRefreshToken as Mock).mockReturnValue("expired-token");
      (refreshTokens as Mock).mockRejectedValue(new Error("Token expired"));

      await useAuthStore.getState().checkAuth();

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(false);
      expect(clearTokens).toHaveBeenCalled();
    });
  });

  describe("clearError", () => {
    it("должен очистить ошибку", () => {
      useAuthStore.setState({ error: "Какая-то ошибка" });

      useAuthStore.getState().clearError();

      expect(useAuthStore.getState().error).toBeNull();
    });
  });
});
