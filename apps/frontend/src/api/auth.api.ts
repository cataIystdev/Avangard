/**
 * API-клиент для эндпоинтов аутентификации
 *
 * Оборачивает HTTP-запросы к бэкенду (через API Gateway)
 * в типизированные функции для удобства вызова из компонентов и сторов.
 *
 * Эндпоинты:
 * - POST /auth/register -- регистрация
 * - POST /auth/login -- вход
 * - POST /auth/refresh -- обновление токенов
 *
 * @module api/auth
 */

import api from "./axios";
import type { ApiResponse, AuthData, LoginBody, RegisterBody } from "@/types";

/**
 * Регистрация нового пользователя.
 *
 * Отправляет username, email и password на бэкенд.
 * При успехе возвращает данные пользователя и пару токенов.
 *
 * @param body - Данные для регистрации
 * @returns Ответ API с данными аутентификации
 */
export async function registerApi(
  body: RegisterBody
): Promise<ApiResponse<AuthData>> {
  const { data } = await api.post<ApiResponse<AuthData>>(
    "/auth/register",
    body
  );
  return data;
}

/**
 * Вход в систему.
 *
 * Отправляет email и password на бэкенд.
 * При успехе возвращает данные пользователя и пару токенов.
 *
 * @param body - Данные для входа
 * @returns Ответ API с данными аутентификации
 */
export async function loginApi(
  body: LoginBody
): Promise<ApiResponse<AuthData>> {
  const { data } = await api.post<ApiResponse<AuthData>>("/auth/login", body);
  return data;
}

/**
 * Обновление пары токенов.
 *
 * Отправляет текущий refreshToken и получает новую пару токенов.
 * Используется interceptor-ом для автоматического обновления.
 *
 * @param refreshToken - Текущий refresh-токен
 * @returns Ответ API с новыми данными аутентификации
 */
export async function refreshApi(
  refreshToken: string
): Promise<ApiResponse<AuthData>> {
  const { data } = await api.post<ApiResponse<AuthData>>("/auth/refresh", {
    refreshToken,
  });
  return data;
}
