/**
 * Маршруты сообщений
 *
 * REST API эндпоинты для работы с сообщениями каналов:
 * получение истории и отправка новых сообщений.
 *
 * Все маршруты извлекают userId из X-User-Id и проверяют доступ к каналу.
 *
 * @module routes/message
 */

import { Elysia, t } from "elysia";
import { extractUserId } from "../middleware/auth.middleware";
import { verifyChannelAccess } from "../middleware/channel-access.middleware";
import { verifyPermission } from "../middleware/permission-check";
import { saveMessage, getMessages } from "../services/message.service";
import { MessageServiceError } from "../errors";
import { Permissions } from "@avangard/types";

/**
 * Elysia-плагин с маршрутами сообщений.
 *
 * Эндпоинты:
 * - GET /channels/:channelId/messages -- история сообщений
 * - POST /channels/:channelId/messages -- отправка сообщения
 */
export const messageRoutes = new Elysia({ prefix: "/channels" })
  /**
   * GET /channels/:channelId/messages -- История сообщений канала.
   *
   * Возвращает последние 50 сообщений (настраивается через `limit`).
   * Поддерживает cursor-пагинацию через параметр `before`.
   * Проверяет доступ пользователя к каналу через PostgreSQL.
   */
  .get(
    "/:channelId/messages",
    async ({ params, query, headers }) => {
      try {
        const userId = extractUserId(headers);
        await verifyChannelAccess(params.channelId, userId);
        await verifyPermission(params.channelId, userId, Permissions.VIEW_CHANNEL, "VIEW_CHANNEL");

        const messages = await getMessages(
          params.channelId,
          query.limit ? parseInt(query.limit, 10) : 50,
          query.before
        );

        return {
          success: true as const,
          data: messages,
        };
      } catch (error) {
        if (error instanceof MessageServiceError) {
          return new Response(
            JSON.stringify({
              success: false,
              message: error.message,
              code: error.code,
            }),
            {
              status: error.statusCode,
              headers: { "Content-Type": "application/json" },
            }
          );
        }
        throw error;
      }
    },
    {
      params: t.Object({
        channelId: t.String({ description: "Идентификатор канала" }),
      }),
      query: t.Object({
        limit: t.Optional(t.String({ description: "Количество сообщений (1-100)" })),
        before: t.Optional(t.String({ description: "Cursor-пагинация: ID сообщения" })),
      }),
    }
  )

  /**
   * POST /channels/:channelId/messages -- Отправка сообщения.
   *
   * Сохраняет сообщение в ScyllaDB и публикует событие
   * MESSAGE_CREATE в Redis Pub/Sub. Проверяет доступ к каналу.
   */
  .post(
    "/:channelId/messages",
    async ({ params, body, headers }) => {
      try {
        const userId = extractUserId(headers);
        await verifyChannelAccess(params.channelId, userId);
        await verifyPermission(params.channelId, userId, Permissions.SEND_MESSAGES, "SEND_MESSAGES");

        /** RBAC: проверка ATTACH_FILES при наличии вложения */
        if (body.attachmentUrl) {
          await verifyPermission(params.channelId, userId, Permissions.ATTACH_FILES, "ATTACH_FILES");
        }

        const message = await saveMessage(
          params.channelId,
          userId,
          body.content,
          body.attachmentUrl
        );

        return new Response(
          JSON.stringify({
            success: true,
            data: message,
          }),
          {
            status: 201,
            headers: { "Content-Type": "application/json" },
          }
        );
      } catch (error) {
        if (error instanceof MessageServiceError) {
          return new Response(
            JSON.stringify({
              success: false,
              message: error.message,
              code: error.code,
            }),
            {
              status: error.statusCode,
              headers: { "Content-Type": "application/json" },
            }
          );
        }
        throw error;
      }
    },
    {
      params: t.Object({
        channelId: t.String({ description: "Идентификатор канала" }),
      }),
      body: t.Object({
        content: t.String({
          minLength: 1,
          maxLength: 4000,
          description: "Текстовое содержимое сообщения",
        }),
        attachmentUrl: t.Optional(t.String({
          description: "URL вложения (изображение, файл)",
        })),
      }),
    }
  );
