/**
 * Модуль конфигурации auth-service
 *
 * Загружает и валидирует переменные окружения, необходимые для работы
 * сервиса аутентификации. При отсутствии обязательных переменных
 * выбрасывается ошибка с подробным описанием.
 *
 * Bun автоматически загружает `.env` из корня монорепо.
 *
 * @module config
 */

/**
 * Конфигурация сервиса аутентификации.
 *
 * Содержит все параметры, необходимые для работы auth-service:
 * порт, подключения к БД и Redis, секреты JWT, TTL токенов.
 */
export interface AuthServiceConfig {
  /** Порт, на котором слушает auth-service */
  port: number;

  /** URL подключения к PostgreSQL */
  databaseUrl: string;

  /** URL подключения к Redis */
  redisUrl: string;

  /** Секретный ключ для подписи access-токенов */
  jwtSecret: string;

  /** Секретный ключ для подписи refresh-токенов */
  jwtRefreshSecret: string;

  /** Время жизни access-токена (в секундах) */
  accessTokenTtl: number;

  /** Время жизни refresh-токена (в секундах) */
  refreshTokenTtl: number;
}

/**
 * Разбирает строку TTL (например, "15m", "7d") в число секунд.
 *
 * Поддерживаемые суффиксы:
 * - `s` — секунды
 * - `m` — минуты
 * - `h` — часы
 * - `d` — дни
 *
 * @param ttlString - Строка с TTL (например, "15m")
 * @param defaultSeconds - Значение по умолчанию в секундах
 * @returns Количество секунд
 */
function parseTtl(ttlString: string | undefined, defaultSeconds: number): number {
  if (!ttlString) return defaultSeconds;

  const match = ttlString.match(/^(\d+)([smhd])$/);
  if (!match) return defaultSeconds;

  const value = parseInt(match[1], 10);
  const unit = match[2];

  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  };

  return value * (multipliers[unit] ?? 1);
}

/**
 * Загружает и валидирует конфигурацию из переменных окружения.
 *
 * Проверяет наличие всех обязательных переменных. При отсутствии
 * хотя бы одной — выбрасывает ошибку со списком недостающих.
 *
 * @returns Конфигурация auth-service
 * @throws Error — если обязательные переменные окружения не заданы
 */
export function loadConfig(): AuthServiceConfig {
  const requiredVars = [
    "DATABASE_URL",
    "REDIS_URL",
    "JWT_SECRET",
    "JWT_REFRESH_SECRET",
  ] as const;

  /** Поиск отсутствующих переменных */
  const missing = requiredVars.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Отсутствуют обязательные переменные окружения: ${missing.join(", ")}. ` +
        "Проверьте файл .env в корне проекта."
    );
  }

  return {
    port: parseInt(process.env.AUTH_SERVICE_PORT ?? "3001", 10),
    databaseUrl: process.env.DATABASE_URL!,
    redisUrl: process.env.REDIS_URL!,
    jwtSecret: process.env.JWT_SECRET!,
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET!,
    accessTokenTtl: parseTtl(process.env.ACCESS_TOKEN_TTL, 900),
    refreshTokenTtl: parseTtl(process.env.REFRESH_TOKEN_TTL, 604800),
  };
}

/**
 * Singleton конфигурации auth-service.
 *
 * Загружается один раз при импорте модуля и переиспользуется
 * во всех частях сервиса.
 */
export const config = loadConfig();
