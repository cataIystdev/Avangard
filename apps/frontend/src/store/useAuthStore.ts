/**
 * Zustand-стор аутентификации
 *
 * Централизованное управление состоянием авторизации:
 * - Данные текущего пользователя
 * - Флаги isAuthenticated и isLoading
 * - Действия: login, register, logout, checkAuth
 *
 * Стратегия хранения токенов:
 * - accessToken: в памяти (Zustand) + localStorage (для восстановления)
 * - refreshToken: в localStorage
 * - При перезагрузке: checkAuth() вызывает /auth/refresh
 *
 * @module store/useAuthStore
 */

import { create } from "zustand";
import type { User, LoginBody, RegisterBody } from "@/types";
import { loginApi, registerApi } from "@/api/auth.api";
import {
  setAccessToken,
  setRefreshToken,
  getRefreshToken,
  clearTokens,
  refreshTokens,
} from "@/api/axios";

/** Интерфейс состояния стора аутентификации */
interface AuthState {
  /** Данные текущего пользователя (null, если не авторизован) */
  user: User | null;
  /** Флаг авторизации */
  isAuthenticated: boolean;
  /** Флаг загрузки (при checkAuth или login/register) */
  isLoading: boolean;
  /** Текущая ошибка (для отображения в формах) */
  error: string | null;

  /**
   * Вход в систему.
   * Отправляет запрос на /auth/login, сохраняет токены и пользователя.
   */
  login: (body: LoginBody) => Promise<void>;

  /**
   * Регистрация нового пользователя.
   * Отправляет запрос на /auth/register, сохраняет токены и пользователя.
   */
  register: (body: RegisterBody) => Promise<void>;

  /**
   * Выход из системы.
   * Очищает токены и данные пользователя.
   */
  logout: () => void;

  /**
   * Проверка и восстановление сессии при перезагрузке.
   * Берет refreshToken из localStorage, вызывает /auth/refresh.
   */
  checkAuth: () => Promise<void>;

  /** Очистка ошибки */
  clearError: () => void;

  /** Прямая установка данных пользователя (для обновления аватара и др.) */
  setUser: (user: User) => void;
}

/**
 * Стор аутентификации на Zustand.
 *
 * Используется во всем приложении для проверки авторизации,
 * получения данных пользователя, логина/регистрации/выхода.
 */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  login: async (body: LoginBody) => {
    set({ isLoading: true, error: null });
    try {
      const response = await loginApi(body);
      if (response.success && response.data) {
        const { user, accessToken, refreshToken } = response.data;
        setAccessToken(accessToken);
        setRefreshToken(refreshToken);
        set({ user, isAuthenticated: true, isLoading: false });
      } else {
        set({
          error: response.message || "Ошибка входа",
          isLoading: false,
        });
      }
    } catch (err: unknown) {
      const message = extractErrorMessage(err, "Ошибка входа");
      set({ error: message, isLoading: false });
    }
  },

  register: async (body: RegisterBody) => {
    set({ isLoading: true, error: null });
    try {
      const response = await registerApi(body);
      if (response.success && response.data) {
        const { user, accessToken, refreshToken } = response.data;
        setAccessToken(accessToken);
        setRefreshToken(refreshToken);
        set({ user, isAuthenticated: true, isLoading: false });
      } else {
        set({
          error: response.message || "Ошибка регистрации",
          isLoading: false,
        });
      }
    } catch (err: unknown) {
      const message = extractErrorMessage(err, "Ошибка регистрации");
      set({ error: message, isLoading: false });
    }
  },

  logout: () => {
    clearTokens();
    set({ user: null, isAuthenticated: false, error: null });
  },

  checkAuth: async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      set({ isLoading: false, isAuthenticated: false });
      return;
    }

    try {
      /**
       * refreshTokens() — единая точка обновления.
       * Если axios interceptor уже вызвал refresh (race condition),
       * вернётся тот же Promise (дедупликация).
       * Токены (access + refresh) обновляются внутри refreshTokens().
       */
      const result = await refreshTokens();
      if (result) {
        set({ user: result.user, isAuthenticated: true, isLoading: false });
      } else {
        clearTokens();
        set({ isLoading: false, isAuthenticated: false });
      }
    } catch {
      clearTokens();
      set({ isLoading: false, isAuthenticated: false });
    }
  },

  clearError: () => set({ error: null }),

  setUser: (user: User) => set({ user }),
}));

/**
 * Извлекает сообщение об ошибке из объекта ошибки Axios.
 * Проверяет наличие бэкенд-сообщения в response.data.message.
 *
 * @param err - Объект ошибки
 * @param fallback - Сообщение по умолчанию
 * @returns Читаемое сообщение об ошибке
 */
function extractErrorMessage(err: unknown, fallback: string): string {
  if (
    err &&
    typeof err === "object" &&
    "response" in err &&
    err.response &&
    typeof err.response === "object" &&
    "data" in err.response &&
    err.response.data &&
    typeof err.response.data === "object" &&
    "message" in err.response.data &&
    typeof err.response.data.message === "string"
  ) {
    return err.response.data.message;
  }
  return fallback;
}
