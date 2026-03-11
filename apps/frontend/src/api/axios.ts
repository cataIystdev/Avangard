/**
 * Конфигурация Axios для работы с API Gateway
 *
 * Создает единственный экземпляр Axios с базовым URL,
 * request-интерсептором (добавление JWT) и response-интерсептором
 * (автоматическое обновление токенов при 401).
 *
 * Схема хранения токенов:
 * - accessToken: хранится в памяти + localStorage (fallback)
 * - refreshToken: хранится в localStorage
 *
 * КРИТИЧНО: refreshTokens() — единственная точка обновления токенов.
 * И checkAuth(), и axios interceptor используют её через общую очередь.
 * Это предотвращает race condition при ротации refresh-токенов.
 *
 * @module api/axios
 */

import axios from "axios";
import type { ApiResponse, AuthData } from "@/types";

/**
 * Экземпляр Axios с базовым URL, указывающим на API Gateway.
 * Vite proxy перенаправляет /api на http://localhost:3000.
 */
const api = axios.create({
  baseURL: "/api/v1",
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Ключ для хранения refresh-токена в localStorage.
 * Выбран underscore-префикс для визуального отделения от обычных ключей.
 */
const REFRESH_TOKEN_KEY = "_avangard_refresh_token";
const ACCESS_TOKEN_KEY = "_avangard_access_token";

/**
 * Получает accessToken из памяти (localStorage как fallback).
 * В Zustand store токен хранится в памяти, но при перезагрузке
 * страницы восстановление происходит через refresh-эндпоинт.
 */
let memoryAccessToken: string | null = null;

/** Устанавливает accessToken в памяти */
export function setAccessToken(token: string | null): void {
  memoryAccessToken = token;
  if (token) {
    localStorage.setItem(ACCESS_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
  }
}

/** Получает текущий accessToken */
export function getAccessToken(): string | null {
  return memoryAccessToken || localStorage.getItem(ACCESS_TOKEN_KEY);
}

/** Сохраняет refreshToken в localStorage */
export function setRefreshToken(token: string | null): void {
  if (token) {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
}

/** Получает refreshToken из localStorage */
export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

/** Очищает все токены (при logout) */
export function clearTokens(): void {
  memoryAccessToken = null;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

/* ───────────────────────────────────
   Единая точка обновления токенов
   ─────────────────────────────────── */

/**
 * Текущий Promise обновления токенов.
 *
 * Если не null — refresh уже выполняется. Все последующие вызовы
 * refreshTokens() получат тот же Promise (= один HTTP-запрос).
 * Это предотвращает race condition: checkAuth() и axios interceptor
 * не могут одновременно отправить два запроса с одним refresh-токеном.
 */
let refreshPromise: Promise<AuthData | null> | null = null;

/**
 * Обновление пары токенов (access + refresh).
 *
 * ЕДИНАЯ ТОЧКА ОБНОВЛЕНИЯ:
 * - Если refresh уже идёт — возвращает тот же Promise (дедупликация)
 * - Обновляет токены в localStorage и в памяти
 * - При ошибке — возвращает null (caller решает что делать)
 *
 * Используется и checkAuth(), и axios response interceptor.
 */
export async function refreshTokens(): Promise<AuthData | null> {
  // Если refresh уже идёт — вернуть тот же Promise
  if (refreshPromise) return refreshPromise;

  const currentRefreshToken = getRefreshToken();
  if (!currentRefreshToken) return null;

  refreshPromise = (async () => {
    try {
      // Используем чистый axios (не api instance) чтобы не попасть в interceptor
      const { data } = await axios.post<ApiResponse<AuthData>>(
        "/api/v1/auth/refresh",
        { refreshToken: currentRefreshToken }
      );

      if (data.success && data.data) {
        const { accessToken, refreshToken: newRefreshToken } = data.data;
        setAccessToken(accessToken);
        setRefreshToken(newRefreshToken);
        return data.data;
      }

      return null;
    } catch {
      return null;
    } finally {
      // Сбросить Promise — следующий вызов сделает новый запрос
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/* ───────────────────────────────────
   Interceptors
   ─────────────────────────────────── */

/**
 * Request Interceptor
 *
 * Перед каждым запросом извлекает accessToken из памяти
 * и добавляет его в заголовок Authorization.
 */
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response Interceptor
 *
 * При получении 401 (Unauthorized):
 * 1. Вызывает refreshTokens() (дедуплицированный)
 * 2. При успехе — повторяет оригинальный запрос
 * 3. При неудаче — очищает токены и перенаправляет на /login
 */
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    /** Пропускаем, если это не 401 или запрос уже повторялся */
    if (error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    /** Пропускаем refresh и login/register запросы */
    if (
      originalRequest.url?.includes("/auth/refresh") ||
      originalRequest.url?.includes("/auth/login") ||
      originalRequest.url?.includes("/auth/register")
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const result = await refreshTokens();

      if (result) {
        originalRequest.headers.Authorization = `Bearer ${result.accessToken}`;
        return api(originalRequest);
      }

      // Refresh не удался
      clearTokens();
      window.location.href = "/login";
      return Promise.reject(error);
    } catch (refreshError) {
      clearTokens();
      window.location.href = "/login";
      return Promise.reject(refreshError);
    }
  }
);

export default api;
