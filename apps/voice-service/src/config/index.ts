/**
 * Конфигурация Voice Service
 *
 * Загружает переменные окружения, необходимые для работы
 * сервиса голосовых каналов: параметры LiveKit, Redis и порт.
 *
 * @module config
 */

/**
 * Интерфейс конфигурации Voice Service.
 */
export interface VoiceServiceConfig {
  /** Порт HTTP-сервера */
  port: number;

  /** URL подключения к Redis */
  redisUrl: string;

  /** API-ключ LiveKit */
  livekitApiKey: string;

  /** Секретный ключ LiveKit */
  livekitApiSecret: string;

  /** URL LiveKit Server */
  livekitUrl: string;
}

/**
 * Загружает конфигурацию из переменных окружения.
 *
 * @returns Конфигурация Voice Service
 * @throws Error при отсутствии обязательных переменных
 */
function loadConfig(): VoiceServiceConfig {
  const livekitApiKey = process.env.LIVEKIT_API_KEY;
  const livekitApiSecret = process.env.LIVEKIT_API_SECRET;
  const livekitUrl = process.env.LIVEKIT_URL;

  if (!livekitApiKey || !livekitApiSecret || !livekitUrl) {
    throw new Error(
      "Переменные LIVEKIT_API_KEY, LIVEKIT_API_SECRET и LIVEKIT_URL обязательны. " +
        "Укажите их в файле .env"
    );
  }

  return {
    port: parseInt(process.env.VOICE_SERVICE_PORT ?? "3007", 10),
    redisUrl: process.env.REDIS_URL ?? "redis://localhost:6380",
    livekitApiKey,
    livekitApiSecret,
    livekitUrl,
  };
}

/**
 * Singleton конфигурации Voice Service.
 */
export const config = loadConfig();
