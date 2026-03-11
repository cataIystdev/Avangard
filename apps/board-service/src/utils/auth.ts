/**
 * Общая утилита для извлечения ID пользователя
 *
 * @module utils/auth
 */

import { ForbiddenError } from "../errors";

/**
 * Извлекает X-User-Id из заголовков запроса.
 * API Gateway проверяет JWT и передает проверенный ID в этом заголовке.
 *
 * @param headers - Заголовки запроса
 * @returns Идентификатор пользователя
 * @throws ForbiddenError -- если заголовок отсутствует
 */
export function extractUserId(headers: Record<string, string | undefined>): string {
  const userId = headers["x-user-id"];
  if (!userId) {
    throw new ForbiddenError("Требуется авторизация: X-User-Id отсутствует");
  }
  return userId;
}
