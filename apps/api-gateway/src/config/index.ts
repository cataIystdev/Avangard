/**
 * Модуль конфигурации API Gateway
 *
 * Загружает и валидирует переменные окружения, необходимые для работы
 * API Gateway. Определяет порт сервера, URL-адреса микросервисов
 * и секрет для валидации JWT-токенов.
 *
 * Bun автоматически загружает `.env` из корня монорепо.
 *
 * @module config
 */

/**
 * Конфигурация API Gateway.
 */
export interface GatewayConfig {
  /** Порт, на котором слушает API Gateway */
  port: number;

  /** URL auth-service для проксирования запросов аутентификации */
  authServiceUrl: string;

  /** URL core-service для проксирования запросов к серверам/каналам */
  coreServiceUrl: string;

  /** URL messages-service для проксирования запросов к сообщениям */
  messagesServiceUrl: string;

  /** URL storage-service для загрузки и отдачи медиафайлов */
  storageServiceUrl: string;

  /** URL search-service для поиска сообщений */
  searchServiceUrl: string;

  /** URL voice-service для голосовых каналов */
  voiceServiceUrl: string;

  /** URL board-service для Kanban-досок */
  boardServiceUrl: string;

  /** Секретный ключ для валидации JWT-токенов */
  jwtSecret: string;
}

/**
 * Загружает конфигурацию из переменных окружения.
 *
 * @returns Конфигурация API Gateway
 */
export function loadConfig(): GatewayConfig {
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error(
      "Переменная окружения JWT_SECRET не задана. " +
        "Укажите секрет для валидации JWT в файле .env"
    );
  }


  return {
    port: parseInt(process.env.GATEWAY_PORT ?? "3000", 10),
    authServiceUrl: process.env.AUTH_SERVICE_URL ?? "http://localhost:3001",
    coreServiceUrl: process.env.CORE_SERVICE_URL ?? "http://localhost:3002",
    messagesServiceUrl: process.env.MESSAGES_SERVICE_URL ?? "http://localhost:3003",
    storageServiceUrl: process.env.STORAGE_SERVICE_URL ?? "http://localhost:3005",
    searchServiceUrl: process.env.SEARCH_SERVICE_URL ?? "http://localhost:3006",
    voiceServiceUrl: process.env.VOICE_SERVICE_URL ?? "http://localhost:3007",
    boardServiceUrl: process.env.BOARD_SERVICE_URL ?? "http://localhost:3008",
    jwtSecret,
  };
}

/**
 * Singleton конфигурации API Gateway.
 *
 * Загружается один раз при импорте модуля и переиспользуется
 * во всех частях сервиса.
 */
export const config = loadConfig();
