/**
 * Маршруты проверки работоспособности (health check)
 *
 * Предоставляет эндпоинт для мониторинга состояния API Gateway.
 * Используется системами мониторинга, балансировщиками нагрузки
 * и Docker healthcheck.
 *
 * @module routes/health
 */

import { Elysia } from "elysia";

/**
 * Elysia-плагин с маршрутами проверки работоспособности.
 *
 * Маршруты:
 * - `GET /health` — статус API Gateway
 */
export const healthRoutes = new Elysia()
  /**
   * GET /health — проверка работоспособности API Gateway.
   *
   * Возвращает статус сервиса, название и текущую метку времени.
   * Ответ 200 означает, что Gateway запущен и принимает запросы.
   *
   * @returns Объект со статусом, названием сервиса и временной меткой
   */
  .get("/health", () => ({
    status: "ok",
    service: "api-gateway",
    timestamp: new Date().toISOString(),
  }));
