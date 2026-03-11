/**
 * JWT Middleware для API Gateway
 *
 * Валидирует Access Token из заголовка `Authorization: Bearer <token>`.
 * Использует библиотеку jose для проверки подписи и срока действия.
 * Тот же секрет (JWT_SECRET), что и в auth-service.
 *
 * При успешной валидации извлекает userId из payload токена
 * и добавляет его в контекст для последующего проксирования.
 *
 * @module middleware/jwt
 */

import { jwtVerify } from "jose";
import { config } from "../config";

/**
 * Секретный ключ для верификации access-токенов.
 * Должен совпадать с ключом в auth-service.
 */
const jwtSecret = new TextEncoder().encode(config.jwtSecret);

/**
 * Результат валидации JWT-токена.
 */
export interface JwtValidationResult {
  /** Признак успешности валидации */
  valid: boolean;
  /** Идентификатор пользователя (при успешной валидации) */
  userId?: string;
  /** Сообщение об ошибке (при неуспешной валидации) */
  error?: string;
}

/**
 * Валидирует JWT access-токен.
 *
 * Проверяет:
 * - Наличие заголовка Authorization
 * - Формат заголовка (Bearer <token>)
 * - Подпись токена (HS256)
 * - Срок действия (exp)
 * - Издателя (issuer: avangard-auth)
 *
 * @param authorizationHeader - Значение заголовка Authorization
 * @returns Результат валидации с userId при успехе
 */
export async function validateJwt(
  authorizationHeader: string | undefined
): Promise<JwtValidationResult> {
  if (!authorizationHeader || typeof authorizationHeader !== "string") {
    return { valid: false, error: "Заголовок Authorization отсутствует" };
  }

  if (!authorizationHeader.startsWith("Bearer ")) {
    return { valid: false, error: "Некорректный формат заголовка Authorization" };
  }

  const token = authorizationHeader.slice(7);

  if (!token) {
    return { valid: false, error: "Токен отсутствует" };
  }

  try {
    const { payload } = await jwtVerify(token, jwtSecret, {
      issuer: "avangard-auth",
    });

    const userId = payload.userId as string | undefined;

    if (!userId) {
      return { valid: false, error: "Токен не содержит userId" };
    }

    return { valid: true, userId };
  } catch {
    return { valid: false, error: "Невалидный или просроченный токен" };
  }
}
