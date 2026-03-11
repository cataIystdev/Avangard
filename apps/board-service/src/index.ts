/**
 * Board Service
 *
 * Точка входа в микросервис Kanban-досок.
 * Подключает маршруты, обрабатывает ошибки и запускает HTTP-сервер.
 *
 * @module index
 */

import { Elysia } from "elysia";
import { config } from "./config";
import { boardRoutes } from "./routes/board.routes";
import { columnRoutes } from "./routes/column.routes";
import { cardRoutes } from "./routes/card.routes";
import { BoardError } from "./errors";
import { HttpStatus } from "@avangard/types";

/**
 * Инициализация и настройка Elysia-приложения.
 */
const app = new Elysia()
  /** Глобальный обработчик ошибок */
  .onError(({ error, set }) => {
    if (error instanceof BoardError) {
      set.status = error.statusCode;
      return {
        success: false,
        message: error.message,
        code: error.code,
      };
    }

    if (error.message?.includes("Validation")) {
      set.status = HttpStatus.BAD_REQUEST;
      return {
        success: false,
        message: "Ошибка валидации",
        code: "VALIDATION_ERROR",
      };
    }

    console.error("❌ Необработанная ошибка Board Service:", error);
    set.status = HttpStatus.INTERNAL_SERVER_ERROR;
    return {
      success: false,
      message: "Внутренняя ошибка сервера",
      code: "INTERNAL_ERROR",
    };
  })

  /** Эндпоинт для проверки здоровья сервиса */
  .get("/health", () => ({ status: "ok", service: "board-service" }))

  /** Подключение маршрутов API */
  .group("/api/v1", (api) =>
    api
      .use(boardRoutes)
      .use(columnRoutes)
      .use(cardRoutes)
  );

/**
 * Запуск HTTP-сервера.
 */
app.listen(config.port, () => {
  console.log(`🚀 Board Service запущен на порту ${config.port}`);
});

export type App = typeof app;
