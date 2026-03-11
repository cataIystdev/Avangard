/**
 * Модуль работы с Redis
 *
 * Предоставляет клиент Redis и функции для управления refresh-токенами.
 * Refresh-токены хранятся в Redis с привязкой к идентификатору пользователя
 * и автоматически удаляются по истечении TTL.
 *
 * Формат ключей в Redis:
 * - `refresh:<token>` → `userId` (для поиска пользователя по токену)
 *
 * @module lib/redis
 */

import Redis from "ioredis";
import { config } from "../config";

/**
 * Клиент Redis для работы с refresh-токенами.
 *
 * Подключение создаётся при импорте модуля.
 * Параметры подключения берутся из конфигурации (`REDIS_URL`).
 *
 * При ошибке подключения — логирует предупреждение,
 * но не прерывает работу сервиса (Redis может стать доступен позже).
 */
export const redis = new Redis(config.redisUrl, {
  maxRetriesPerRequest: 3,
  retryStrategy(times: number): number | null {
    /** Экспоненциальная задержка с верхним пределом 3 секунды */
    const delay = Math.min(times * 200, 3000);
    return delay;
  },
});

/** Обработка событий подключения для логирования */
redis.on("connect", () => {
  console.log("🔗 Redis: подключение установлено");
});

redis.on("error", (error: Error) => {
  console.error("❌ Redis: ошибка подключения:", error.message);
});

/**
 * Префикс ключей для refresh-токенов в Redis.
 * Используется для изоляции ключей аутентификации от прочих данных.
 */
const REFRESH_TOKEN_PREFIX = "refresh:";

/**
 * Сохраняет refresh-токен в Redis с привязкой к идентификатору пользователя.
 *
 * Ключ: `refresh:<token>`, значение: `userId`.
 * TTL задаётся из конфигурации (`refreshTokenTtl`).
 *
 * @param userId - Идентификатор пользователя (UUID)
 * @param token - Refresh-токен (строка)
 * @param ttl - Время жизни в секундах (по умолчанию из конфигурации)
 */
export async function setRefreshToken(
  userId: string,
  token: string,
  ttl: number = config.refreshTokenTtl
): Promise<void> {
  const key = `${REFRESH_TOKEN_PREFIX}${token}`;
  await redis.set(key, userId, "EX", ttl);
}

/**
 * Получает идентификатор пользователя по refresh-токену из Redis.
 *
 * @param token - Refresh-токен для поиска
 * @returns Идентификатор пользователя (UUID) или `null`, если токен не найден / истёк
 */
export async function getRefreshToken(token: string): Promise<string | null> {
  const key = `${REFRESH_TOKEN_PREFIX}${token}`;
  return redis.get(key);
}

/**
 * Удаляет refresh-токен из Redis.
 *
 * Используется при ротации токенов: старый токен удаляется,
 * новый — сохраняется. Также используется при логауте.
 *
 * @param token - Refresh-токен для удаления
 */
export async function deleteRefreshToken(token: string): Promise<void> {
  const key = `${REFRESH_TOKEN_PREFIX}${token}`;
  await redis.del(key);
}
