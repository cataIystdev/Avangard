/**
 * Маршруты управления переопределениями прав (Overwrites)
 *
 * Определяет REST API эндпоинты для создания, получения
 * и удаления переопределений прав на уровне каналов.
 *
 * Требуется право MANAGE_CHANNELS или MANAGE_ROLES.
 *
 * @module routes/overwrite
 */

import { Elysia, t } from "elysia";
import {
  Permissions,
  TEXT_CHANNEL_OVERWRITE_MASK,
  VOICE_CHANNEL_OVERWRITE_MASK,
} from "@avangard/types";
import {
  upsertChannelOverwrite,
  deleteChannelOverwrite,
  getChannelOverwritesList,
} from "../services/overwrite.service";
import { CoreError } from "../errors";
import { requireServerPermission } from "../middleware/permission.middleware";
import { extractUserId } from "../middleware/auth.middleware";
import { getChannelById } from "../utils/permission-helpers";

/**
 * Elysia-плагин с маршрутами переопределений.
 *
 * Эндпоинты:
 * - GET    /channels/:channelId/overwrites              -- список
 * - PUT    /channels/:channelId/overwrites               -- создание/обновление
 * - DELETE /channels/:channelId/overwrites/:subjectId    -- удаление
 */
export const overwriteRoutes = new Elysia({ prefix: "/channels" })
  /**
   * GET /channels/:channelId/overwrites -- Список переопределений канала.
   */
  .get(
    "/:channelId/overwrites",
    async ({ params, headers }) => {
      try {
        extractUserId(headers);
        const overwrites = await getChannelOverwritesList(params.channelId);
        return { success: true as const, data: overwrites };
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
    }
  )

  /**
   * PUT /channels/:channelId/overwrites -- Создание/обновление переопределения.
   *
   * Требует MANAGE_CHANNELS или MANAGE_ROLES на сервере канала.
   */
  .put(
    "/:channelId/overwrites",
    async ({ params, body, headers }) => {
      try {
        /** Определение serverId через данные канала */
        const channel = await getChannelById(params.channelId);
        if (!channel) {
          return new Response(
            JSON.stringify({ success: false, message: "Канал не найден", code: "CHANNEL_NOT_FOUND" }),
            { status: 404, headers: { "Content-Type": "application/json" } }
          );
        }

        /** Проверка прав: MANAGE_CHANNELS или MANAGE_ROLES */
        try {
          await requireServerPermission(headers, channel.serverId, Permissions.MANAGE_CHANNELS);
        } catch {
          await requireServerPermission(headers, channel.serverId, Permissions.MANAGE_ROLES);
        }

        /** Валидация: разрешены только биты, соответствующие типу канала */
        const allowedMask = channel.type === "VOICE"
          ? VOICE_CHANNEL_OVERWRITE_MASK
          : TEXT_CHANNEL_OVERWRITE_MASK;

        const allowBits = BigInt(body.allow);
        const denyBits = BigInt(body.deny);
        const invalidAllow = allowBits & ~allowedMask;
        const invalidDeny = denyBits & ~allowedMask;

        if (invalidAllow !== 0n || invalidDeny !== 0n) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "Переопределение содержит недопустимые биты прав для данного типа канала",
              code: "INVALID_OVERWRITE_BITS",
            }),
            { status: 400, headers: { "Content-Type": "application/json" } }
          );
        }

        const overwrite = await upsertChannelOverwrite(
          params.channelId,
          body.subjectId,
          body.subjectType,
          body.allow,
          body.deny
        );
        return { success: true as const, data: overwrite };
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
        subjectId: t.String({ description: "ID роли или пользователя" }),
        subjectType: t.Union([t.Literal("ROLE"), t.Literal("MEMBER")], {
          description: "Тип субъекта: ROLE или MEMBER",
        }),
        allow: t.String({ description: "Разрешенные биты прав" }),
        deny: t.String({ description: "Запрещенные биты прав" }),
      }),
    }
  )

  /**
   * DELETE /channels/:channelId/overwrites/:subjectId -- Удаление переопределения.
   */
  .delete(
    "/:channelId/overwrites/:subjectId",
    async ({ params, headers }) => {
      try {
        const channel = await getChannelById(params.channelId);
        if (!channel) {
          return new Response(
            JSON.stringify({ success: false, message: "Канал не найден", code: "CHANNEL_NOT_FOUND" }),
            { status: 404, headers: { "Content-Type": "application/json" } }
          );
        }

        try {
          await requireServerPermission(headers, channel.serverId, Permissions.MANAGE_CHANNELS);
        } catch {
          await requireServerPermission(headers, channel.serverId, Permissions.MANAGE_ROLES);
        }

        await deleteChannelOverwrite(params.channelId, params.subjectId);
        return { success: true as const, message: "Переопределение удалено" };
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
        subjectId: t.String({ description: "ID субъекта переопределения" }),
      }),
    }
  );
