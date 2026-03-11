/**
 * Модуль валидации JWT для WebSocket Gateway
 *
 * Валидирует JWT-токены, передаваемые через query parameter `token`
 * при установке WebSocket-соединения.
 *
 * Использует тот же секрет и issuer, что auth-service,
 * обеспечивая единую систему аутентификации.
 *
 * @module lib/jwt
 */

import { jwtVerify } from "jose";
import { config } from "../config";

/**
/**
 * Возвращает секретный ключ для верификации JWT.
 * Вычисляется лениво для поддержки тестов (когда config.jwtSecret меняется).
 */
function getJwtSecret() {
  return new TextEncoder().encode(config.jwtSecret);
}

/**
 * Результат валидации JWT-токена.
 */
export interface JwtValidationResult {
  /** Признак валидности токена */
  valid: boolean;

  /** Идентификатор пользователя из payload токена */
  userId?: string;

  /** Имя пользователя из payload токена */
  username?: string;

  /** Описание ошибки (при невалидном токене) */
  error?: string;
}

/**
 * Валидирует JWT-токен и извлекает данные пользователя.
 *
 * Проверяет подпись (HS256), срок действия и издателя (avangard-auth).
 * При успехе возвращает userId и username из payload.
 *
 * @param token - JWT access-токен
 * @returns Результат валидации с данными пользователя или ошибкой
 */
export async function validateToken(
  token: string
): Promise<JwtValidationResult> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      issuer: "avangard-auth",
    });

    const userId = payload.userId as string | undefined;
    const username = payload.username as string | undefined;

    if (!userId) {
      return { valid: false, error: "Токен не содержит userId" };
    }

    return { valid: true, userId, username };
  } catch {
    return { valid: false, error: "Невалидный или просроченный токен" };
  }
}
