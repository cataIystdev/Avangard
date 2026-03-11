/**
 * Модуль работы с JWT-токенами
 *
 * Предоставляет функции для генерации и верификации
 * access- и refresh-токенов на основе библиотеки jose.
 *
 * Access-токен содержит полезную нагрузку с данными пользователя
 * и имеет короткий срок жизни (15 минут по умолчанию).
 *
 * Refresh-токен генерируется как случайная строка (криптографически стойкая)
 * и хранится в Redis. Не является JWT — это просто ключ для привязки к userId.
 *
 * @module lib/jwt
 */

import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import type { JwtPayload } from "@avangard/types";
import { config } from "../config";

/**
 * Секретный ключ для подписи access-токенов в формате Uint8Array.
 * Используется библиотекой jose для операций HMAC-SHA256.
 */
const accessSecret = new TextEncoder().encode(config.jwtSecret);

/**
 * Генерирует JWT access-токен с полезной нагрузкой пользователя.
 *
 * Токен подписывается алгоритмом HS256 и имеет TTL из конфигурации.
 * Содержит поля: userId, username, email.
 *
 * @param payload - Данные пользователя для включения в токен
 * @returns Подписанный JWT access-токен (строка)
 *
 * @example
 * ```typescript
 * const token = await generateAccessToken({
 *   userId: "550e8400-e29b-41d4-a716-446655440000",
 *   username: "testuser",
 *   email: "test@test.com"
 * });
 * ```
 */
export async function generateAccessToken(payload: JwtPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    username: payload.username,
    email: payload.email,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${config.accessTokenTtl}s`)
    .setIssuer("avangard-auth")
    .setSubject(payload.userId)
    .sign(accessSecret);
}

/**
 * Генерирует криптографически стойкий refresh-токен.
 *
 * Refresh-токен — это случайная строка в формате hex (64 символа, 32 байта).
 * Не является JWT, управляется через Redis (хранение, TTL, ротация).
 *
 * @returns Случайная строка refresh-токена
 */
export function generateRefreshToken(): string {
  /** Генерация 32 случайных байт через криптографический API Bun */
  const bytes = crypto.getRandomValues(new Uint8Array(32));

  /** Преобразование в hex-строку */
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Верифицирует JWT access-токен и извлекает полезную нагрузку.
 *
 * Проверяет подпись, срок действия и издателя токена.
 * При успехе возвращает полезную нагрузку с данными пользователя.
 * При ошибке (просрочен, невалидная подпись) возвращает `null`.
 *
 * @param token - JWT access-токен для верификации
 * @returns Полезная нагрузка токена или `null` при ошибке верификации
 */
export async function verifyAccessToken(
  token: string
): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, accessSecret, {
      issuer: "avangard-auth",
    });

    return {
      userId: payload.userId as string,
      username: payload.username as string,
      email: payload.email as string,
    };
  } catch {
    return null;
  }
}
