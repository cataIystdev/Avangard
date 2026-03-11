/**
 * Точка входа Core Service
 *
 * Инициализирует и запускает Core Service -- микросервис
 * для управления серверами, категориями и каналами.
 *
 * Подключает:
 * - Маршруты серверов и каналов
 * - Health check
 * - Глобальный обработчик ошибок
 *
 * Аутентификация выполняется через заголовок X-User-Id,
 * устанавливаемый API Gateway после валидации JWT.
 *
 * @module index
 */

import { Elysia } from "elysia";
import { serverRoutes } from "./routes/server.routes";
import { channelRoutes } from "./routes/channel.routes";
import { inviteRoutes } from "./routes/invite.routes";
import { roleRoutes } from "./routes/role.routes";
import { overwriteRoutes } from "./routes/overwrite.routes";
import { categoryRoutes } from "./routes/category.routes";
import { config } from "./config";
import { CoreError } from "./errors";

/**
 * Экземпляр Elysia-приложения Core Service.
 */
const app = new Elysia()
  /**
   * Глобальный обработчик ошибок.
   * Перехватывает все необработанные CoreError и формирует ответ.
   */
  .onError(({ error, set }) => {
    if (error instanceof CoreError) {
      set.status = error.statusCode;
      return {
        success: false,
        message: error.message,
        code: error.code,
      };
    }

    console.error("Необработанная ошибка:", error);
    set.status = 500;
    return {
      success: false,
      message: "Внутренняя ошибка сервера",
      code: "INTERNAL_ERROR",
    };
  })

  /**
   * Health check -- проверка работоспособности сервиса.
   * Доступен без авторизации (не требует X-User-Id).
   */
  .get("/health", () => ({
    status: "ok",
    service: "core-service",
    timestamp: new Date().toISOString(),
  }))

  /** Подключение маршрутов серверов */
  .use(serverRoutes)

  /** Подключение маршрутов каналов */
  .use(channelRoutes)

  /** Подключение маршрутов invite-ссылок */
  .use(inviteRoutes)

  /** Подключение маршрутов ролей (RBAC) */
  .use(roleRoutes)

  /** Подключение маршрутов переопределений прав (overwrites) */
  .use(overwriteRoutes)

  /** Подключение маршрутов категорий */
  .use(categoryRoutes)

  /** Запуск HTTP-сервера */
  .listen(config.port);

console.log(
  `Core Service запущен на http://localhost:${app.server?.port}`
);

/** Экспорт приложения для тестирования */
export default app;
