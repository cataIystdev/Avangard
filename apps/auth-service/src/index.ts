/**
 * Точка входа auth-service
 *
 * Инициализирует и запускает микросервис аутентификации Avangard.
 * Создаёт экземпляр Elysia, подключает маршруты аутентификации
 * и запускает HTTP-сервер на порту из конфигурации (по умолчанию 3001).
 *
 * @module index
 */

import { Elysia } from "elysia";
import { authRoutes } from "./routes/auth.routes";
import { usersRoutes } from "./routes/users.routes";
import { config } from "./config";

/**
 * Экземпляр Elysia-приложения auth-service.
 *
 * Подключает:
 * - Маршруты аутентификации (`/auth/register`, `/auth/login`, `/auth/refresh`)
 * - Health check эндпоинт (`/health`)
 */
const app = new Elysia()
  /**
   * Health check эндпоинт.
   *
   * Возвращает статус сервиса для мониторинга и проверки работоспособности.
   * Используется API Gateway, Docker healthcheck и системами мониторинга.
   *
   * @returns Объект со статусом и временной меткой
   */
  .get("/health", () => ({
    status: "ok",
    service: "auth-service",
    timestamp: new Date().toISOString(),
  }))

  /** Подключение маршрутов аутентификации и пользователей */
  .use(authRoutes)
  .use(usersRoutes)

  /** Запуск HTTP-сервера */
  .listen(config.port);

console.log(
  `🔐 Auth Service запущен на http://localhost:${app.server?.port}`
);

/** Экспорт приложения для тестирования */
export default app;
