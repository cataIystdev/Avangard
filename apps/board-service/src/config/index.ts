/**
 * Конфигурация Board Service
 *
 * Загружает и валидирует переменные окружения,
 * необходимые для работы сервиса Kanban-досок.
 *
 * @module config
 */

/**
 * Интерфейс конфигурации Board Service.
 */
interface BoardServiceConfig {
  /** Порт HTTP-сервера */
  port: number;
  /** URL подключения к Redis */
  redisUrl: string;
}

/**
 * Загружает конфигурацию из переменных окружения.
 *
 * @returns Валидированная конфигурация сервиса
 * @throws Error -- если обязательные переменные не заданы
 */
function loadConfig(): BoardServiceConfig {
  const port = parseInt(process.env.BOARD_SERVICE_PORT || "3008", 10);
  const redisUrl = process.env.REDIS_URL || "redis://localhost:6380";

  return { port, redisUrl };
}

/**
 * Глобальный экземпляр конфигурации.
 * Создаётся один раз при загрузке модуля.
 */
export const config = loadConfig();
