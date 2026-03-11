/**
 * Точка входа WebSocket Gateway
 *
 * Инициализирует и запускает WebSocket Gateway -- сервис
 * для удержания WebSocket-соединений и real-time доставки событий.
 *
 * Клиенты подключаются напрямую (минуя API Gateway) для снижения
 * оверхеда. Аутентификация выполняется через JWT в query parameter.
 *
 * @module index
 */

import { Elysia, t } from "elysia";
import { handleOpen, handleMessage, handleClose } from "./handlers/ws.handler";
import { config } from "./config";
import { getStats } from "./lib/connection-manager";

/**
 * Elysia-приложение WebSocket Gateway.
 */
const app = new Elysia()
  /**
   * Health check -- проверка работоспособности и статистика соединений.
   */
  .get("/health", () => {
    const stats = getStats();
    return {
      status: "ok",
      service: "ws-gateway",
      timestamp: new Date().toISOString(),
      connections: stats.users,
      channels: stats.channels,
    };
  })

  /**
   * WebSocket-эндпоинт.
   *
   * Подключение: ws://localhost:3004/ws?token=<JWT>
   *
   * Токен передаётся через query parameter, так как WebSocket API
   * не поддерживает кастомные HTTP-заголовки при upgrade.
   */
  .ws("/ws", {
    /**
     * Валидация query parameters при upgrade.
     */
    query: t.Object({
      token: t.String({ description: "JWT access-токен для аутентификации" }),
    }),

    /**
     * Обработчик нового соединения.
     * JWT-аутентификация, загрузка каналов, подписка на Redis.
     */
    open(ws) {
      handleOpen(ws);
    },

    /**
     * Обработчик входящих сообщений.
     * Обработка TYPING_START / TYPING_STOP событий.
     */
    message(ws, message) {
      handleMessage(ws, message);
    },

    /**
     * Обработчик закрытия соединения.
     * Очистка подписок и маппингов.
     */
    close(ws) {
      handleClose(ws);
    },
  })

  /** Запуск WebSocket-сервера */
  .listen(config.port);

console.log(
  `WebSocket Gateway запущен на http://localhost:${app.server?.port}`
);

export default app;
