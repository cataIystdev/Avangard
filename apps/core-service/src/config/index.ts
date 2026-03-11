/**
 * Модуль конфигурации Core Service
 *
 * Загружает и валидирует переменные окружения, необходимые для работы
 * Core Service. Определяет порт сервера.
 *
 * Bun автоматически загружает `.env` из корня монорепо.
 *
 * @module config
 */

/**
 * Конфигурация Core Service.
 */
export interface CoreServiceConfig {
  /** Порт, на котором слушает Core Service */
  port: number;
}

/**
 * Загружает конфигурацию из переменных окружения.
 *
 * @returns Конфигурация Core Service
 */
export function loadConfig(): CoreServiceConfig {
  return {
    port: parseInt(process.env.CORE_SERVICE_PORT ?? "3002", 10),
  };
}

/**
 * Singleton конфигурации Core Service.
 *
 * Загружается один раз при импорте модуля и переиспользуется
 * во всех частях сервиса.
 */
export const config = loadConfig();
