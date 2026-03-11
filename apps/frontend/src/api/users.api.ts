/**
 * API клиент для управления профилем пользователя
 *
 * Функции для обновления данных текущего пользователя через auth-service.
 * Маршруты проксируются: /api/v1/users/* -> auth-service /users/*
 *
 * @module api/users
 */

import api from "./axios";
import type { ApiResponse, User } from "@/types";

/** Тело запроса на обновление профиля */
export interface UpdateProfileBody {
  /** URL нового аватара (null для удаления) */
  avatarUrl?: string | null;
  /** URL кастомной SVG-темы (null для удаления) */
  profileThemeSvg?: string | null;
}

/**
 * Обновление профиля текущего пользователя.
 *
 * @param body - Поля для обновления (avatarUrl, profileThemeSvg)
 * @returns Обновлённые данные пользователя
 */
export async function updateProfile(
  body: UpdateProfileBody
): Promise<ApiResponse<{ user: User }>> {
  const { data } = await api.patch<ApiResponse<{ user: User }>>(
    "/users/me",
    body
  );
  return data;
}
