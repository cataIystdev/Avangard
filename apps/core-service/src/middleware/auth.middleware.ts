/**
 * Утилита извлечения идентификатора пользователя из заголовков
 *
 * Извлекает userId из заголовка X-User-Id, который устанавливается
 * API Gateway после валидации JWT-токена.
 *
 * @module middleware/auth
 */

import { MissingAuthError } from "../errors";

/**
 * Извлекает идентификатор пользователя из заголовков запроса.
 *
 * API Gateway валидирует JWT-токен и устанавливает заголовок X-User-Id.
 * Core Service доверяет этому заголовку, так как прямой доступ
 * к сервису закрыт (только через Gateway).
 *
 * @param headers - Объект заголовков запроса (Elysia headers)
 * @returns Идентификатор пользователя (UUID)
 * @throws MissingAuthError -- если заголовок X-User-Id отсутствует
 */
export function extractUserId(
  headers: Record<string, string | undefined>
): string {
  const userId = headers["x-user-id"];

  if (!userId) {
    throw new MissingAuthError();
  }

  return userId;
}
