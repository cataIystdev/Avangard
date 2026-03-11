/**
 * Маршруты каналов
 *
 * Определяет REST API эндпоинты для работы с каналами:
 * создание канала на сервере.
 *
 * Создание каналов доступно только пользователям с ролью OWNER или ADMIN.
 *
 * @module routes/channel
 */

import { Elysia, t } from "elysia";
import { createChannel, renameChannel } from "../services/server.service";
import { Permissions } from "@avangard/types";
import { computePermissions } from "../utils/permission-calculator";
import { requireServerPermission } from "../middleware/permission.middleware";
import { CoreError } from "../errors";
import { extractUserId } from "../middleware/auth.middleware";
import { db, channels, eq } from "@avangard/db";

/**
 * Elysia-плагин с маршрутами каналов.
 *
 * Эндпоинты:
 * - POST /servers/:serverId/channels -- создание канала (MANAGE_CHANNELS)
 * - GET /channels/:channelId/permissions -- вычисление прав пользователя
 */
export const channelRoutes = new Elysia()
  /**
   * POST /servers/:serverId/channels -- Создание нового канала.
   *
   * Требует разрешение MANAGE_CHANNELS.
   * Канал может быть привязан к категории (categoryId) или существовать
   * без категории.
   */
  .post(
    "/servers/:serverId/channels",
    async ({ params, body, headers }) => {
      try {
        /** RBAC: проверка MANAGE_CHANNELS */
        await requireServerPermission(headers, params.serverId, Permissions.MANAGE_CHANNELS);

        const channel = await createChannel(
          params.serverId,
          body.name,
          body.type,
          body.categoryId
        );

        return new Response(
          JSON.stringify({
            success: true,
            data: channel,
          }),
          {
            status: 201,
            headers: { "Content-Type": "application/json" },
          }
        );
      } catch (error) {
        if (error instanceof CoreError) {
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
        serverId: t.String({ description: "Идентификатор сервера" }),
      }),
      body: t.Object({
        name: t.String({
          minLength: 1,
          maxLength: 100,
          description: "Название канала",
        }),
        type: t.Union([t.Literal("TEXT"), t.Literal("VOICE")], {
          description: "Тип канала: TEXT или VOICE",
        }),
        categoryId: t.Optional(
          t.String({ description: "Идентификатор категории (необязательный)" })
        ),
      }),
    }
  )

  /**
   * GET /channels/:channelId/permissions -- Вычисление прав пользователя.
   *
   * Возвращает финальную маску прав текущего пользователя для канала
   * с учётом иерархии ролей, category overwrites и channel overwrites.
   * Маска возвращается как строка (bigint → string).
   */
  .get(
    "/channels/:channelId/permissions",
    async ({ params, headers }) => {
      try {
        const userId = extractUserId(headers);

        /** Загрузка serverId из канала */
        const [channel] = await db
          .select({ serverId: channels.serverId })
          .from(channels)
          .where(eq(channels.id, params.channelId))
          .limit(1);

        if (!channel) {
          return new Response(
            JSON.stringify({ success: false, message: "Канал не найден", code: "NOT_FOUND" }),
            { status: 404, headers: { "Content-Type": "application/json" } }
          );
        }

        const permissions = await computePermissions(
          channel.serverId,
          params.channelId,
          userId
        );

        return {
          success: true,
          data: {
            permissions: permissions.toString(),
          },
        };
      } catch (error) {
        if (error instanceof CoreError) {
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
    }
  )

  /**
   * PATCH /channels/:channelId/rename -- Переименование канала.
   *
   * Требует MANAGE_CHANNELS.
   */
  .patch(
    "/channels/:channelId/rename",
    async ({ params, body, headers }) => {
      try {
        const [ch] = await db
          .select({ serverId: channels.serverId })
          .from(channels)
          .where(eq(channels.id, params.channelId))
          .limit(1);

        if (!ch) {
          return new Response(
            JSON.stringify({ success: false, message: "Канал не найден", code: "NOT_FOUND" }),
            { status: 404, headers: { "Content-Type": "application/json" } }
          );
        }

        await requireServerPermission(headers, ch.serverId, Permissions.MANAGE_CHANNELS);

        const channel = await renameChannel(params.channelId, body.name);
        return { success: true as const, data: channel };
      } catch (error) {
        if (error instanceof CoreError) {
          return new Response(
            JSON.stringify({ success: false, message: error.message, code: error.code }),
            { status: error.statusCode, headers: { "Content-Type": "application/json" } }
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
        name: t.String({ minLength: 1, maxLength: 100, description: "Новое название канала" }),
      }),
    }
  );
