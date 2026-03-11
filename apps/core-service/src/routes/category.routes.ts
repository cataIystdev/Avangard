/**
 * Маршруты управления категориями (Category Routes)
 *
 * REST API эндпоинты для создания, удаления категорий,
 * управления их переопределениями прав и перемещения каналов.
 *
 * Для операций с категориями требуется MANAGE_CATEGORIES.
 * Для перемещения каналов требуется MANAGE_CHANNELS.
 *
 * @module routes/category
 */

import { Elysia, t } from "elysia";
import {
  Permissions,
  TEXT_CHANNEL_OVERWRITE_MASK,
  VOICE_CHANNEL_OVERWRITE_MASK,
} from "@avangard/types";
import {
  createCategory,
  deleteCategory,
  moveChannel,
  reorderCategory,
  renameCategory,
} from "../services/server.service";
import {
  upsertCategoryOverwrite,
  deleteCategoryOverwrite,
  getCategoryOverwritesList,
} from "../services/overwrite.service";
import { CoreError } from "../errors";
import { requireServerPermission } from "../middleware/permission.middleware";
import { extractUserId } from "../middleware/auth.middleware";
import { db, categories, channels, eq } from "@avangard/db";

/**
 * Вспомогательная функция: получение serverId из categoryId.
 *
 * @param categoryId - Идентификатор категории
 * @returns serverId или null, если категория не найдена
 */
async function getCategoryServerId(categoryId: string): Promise<string | null> {
  const [cat] = await db
    .select({ serverId: categories.serverId })
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);
  return cat?.serverId ?? null;
}

/**
 * Маска допустимых битов для category overwrites.
 * Категория может содержать и текстовые, и голосовые каналы,
 * поэтому маска объединяет оба набора.
 */
const CATEGORY_OVERWRITE_MASK = TEXT_CHANNEL_OVERWRITE_MASK | VOICE_CHANNEL_OVERWRITE_MASK;

/**
 * Elysia-плагин с маршрутами категорий.
 *
 * Эндпоинты:
 * - POST   /servers/:serverId/categories            -- создание категории
 * - DELETE /categories/:categoryId                   -- удаление категории
 * - GET    /categories/:categoryId/overwrites        -- список overwrites
 * - PUT    /categories/:categoryId/overwrites        -- upsert overwrite
 * - DELETE /categories/:categoryId/overwrites/:subjectId -- удаление overwrite
 * - PATCH  /channels/:channelId/move                 -- перемещение канала
 */
export const categoryRoutes = new Elysia()

  /**
   * POST /servers/:serverId/categories -- Создание категории.
   *
   * Требует MANAGE_CATEGORIES.
   */
  .post(
    "/servers/:serverId/categories",
    async ({ params, body, headers }) => {
      try {
        await requireServerPermission(headers, params.serverId, Permissions.MANAGE_CATEGORIES);

        const category = await createCategory(params.serverId, body.name);
        return new Response(
          JSON.stringify({ success: true, data: category }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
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
        serverId: t.String({ description: "Идентификатор сервера" }),
      }),
      body: t.Object({
        name: t.String({ minLength: 1, maxLength: 100, description: "Название категории" }),
      }),
    }
  )

  /**
   * DELETE /categories/:categoryId -- Удаление категории.
   *
   * Требует MANAGE_CATEGORIES.
   * Каналы из этой категории переводятся в uncategorized.
   */
  .delete(
    "/categories/:categoryId",
    async ({ params, headers }) => {
      try {
        const serverId = await getCategoryServerId(params.categoryId);
        if (!serverId) {
          return new Response(
            JSON.stringify({ success: false, message: "Категория не найдена", code: "CATEGORY_NOT_FOUND" }),
            { status: 404, headers: { "Content-Type": "application/json" } }
          );
        }

        await requireServerPermission(headers, serverId, Permissions.MANAGE_CATEGORIES);
        await deleteCategory(params.categoryId);

        return { success: true, message: "Категория удалена" };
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
        categoryId: t.String({ description: "Идентификатор категории" }),
      }),
    }
  )

  /**
   * GET /categories/:categoryId/overwrites -- Список overwrites категории.
   */
  .get(
    "/categories/:categoryId/overwrites",
    async ({ params, headers }) => {
      try {
        extractUserId(headers);
        const overwrites = await getCategoryOverwritesList(params.categoryId);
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
        categoryId: t.String({ description: "Идентификатор категории" }),
      }),
    }
  )

  /**
   * PUT /categories/:categoryId/overwrites -- Создание/обновление overwrite.
   *
   * Требует MANAGE_CATEGORIES.
   * Валидирует биты: допустимы только channel-level права (text + voice).
   */
  .put(
    "/categories/:categoryId/overwrites",
    async ({ params, body, headers }) => {
      try {
        const serverId = await getCategoryServerId(params.categoryId);
        if (!serverId) {
          return new Response(
            JSON.stringify({ success: false, message: "Категория не найдена", code: "CATEGORY_NOT_FOUND" }),
            { status: 404, headers: { "Content-Type": "application/json" } }
          );
        }

        await requireServerPermission(headers, serverId, Permissions.MANAGE_CATEGORIES);

        /** Валидация битов: допустимы только канальные права */
        const allowBits = BigInt(body.allow);
        const denyBits = BigInt(body.deny);
        const invalidAllow = allowBits & ~CATEGORY_OVERWRITE_MASK;
        const invalidDeny = denyBits & ~CATEGORY_OVERWRITE_MASK;

        if (invalidAllow !== 0n || invalidDeny !== 0n) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "Переопределение содержит недопустимые биты прав для категории",
              code: "INVALID_OVERWRITE_BITS",
            }),
            { status: 400, headers: { "Content-Type": "application/json" } }
          );
        }

        const overwrite = await upsertCategoryOverwrite(
          params.categoryId,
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
        categoryId: t.String({ description: "Идентификатор категории" }),
      }),
      body: t.Object({
        subjectId: t.String({ description: "ID роли или пользователя" }),
        subjectType: t.Union([t.Literal("ROLE"), t.Literal("MEMBER")], {
          description: "Тип субъекта: ROLE или MEMBER",
        }),
        allow: t.String({ description: "Разрешённые биты прав" }),
        deny: t.String({ description: "Запрещённые биты прав" }),
      }),
    }
  )

  /**
   * DELETE /categories/:categoryId/overwrites/:subjectId -- Удаление overwrite.
   *
   * Требует MANAGE_CATEGORIES.
   */
  .delete(
    "/categories/:categoryId/overwrites/:subjectId",
    async ({ params, headers }) => {
      try {
        const serverId = await getCategoryServerId(params.categoryId);
        if (!serverId) {
          return new Response(
            JSON.stringify({ success: false, message: "Категория не найдена", code: "CATEGORY_NOT_FOUND" }),
            { status: 404, headers: { "Content-Type": "application/json" } }
          );
        }

        await requireServerPermission(headers, serverId, Permissions.MANAGE_CATEGORIES);
        await deleteCategoryOverwrite(params.categoryId, params.subjectId);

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
        categoryId: t.String({ description: "Идентификатор категории" }),
        subjectId: t.String({ description: "ID субъекта переопределения" }),
      }),
    }
  )

  /**
   * PATCH /channels/:channelId/move -- Перемещение канала.
   *
   * Обновляет categoryId и position канала.
   * Требует MANAGE_CHANNELS.
   */
  .patch(
    "/channels/:channelId/move",
    async ({ params, body, headers }) => {
      try {
        /** Получение serverId из канала */
        const [ch] = await db
          .select({ serverId: channels.serverId })
          .from(channels)
          .where(eq(channels.id, params.channelId))
          .limit(1);

        if (!ch) {
          return new Response(
            JSON.stringify({ success: false, message: "Канал не найден", code: "CHANNEL_NOT_FOUND" }),
            { status: 404, headers: { "Content-Type": "application/json" } }
          );
        }

        await requireServerPermission(headers, ch.serverId, Permissions.MANAGE_CHANNELS);

        const channel = await moveChannel(
          params.channelId,
          body.categoryId ?? null,
          body.position
        );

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
        categoryId: t.Optional(t.Union([t.String(), t.Null()], {
          description: "Новая категория (null для uncategorized)",
        })),
        position: t.Number({ description: "Новая позиция" }),
      }),
    }
  )

  /**
   * PATCH /categories/:categoryId/position -- Изменение позиции категории.
   *
   * Требует MANAGE_CATEGORIES.
   */
  .patch(
    "/categories/:categoryId/position",
    async ({ params, body, headers }) => {
      try {
        const serverId = await getCategoryServerId(params.categoryId);
        if (!serverId) {
          return new Response(
            JSON.stringify({ success: false, message: "Категория не найдена", code: "CATEGORY_NOT_FOUND" }),
            { status: 404, headers: { "Content-Type": "application/json" } }
          );
        }

        await requireServerPermission(headers, serverId, Permissions.MANAGE_CATEGORIES);

        const category = await reorderCategory(params.categoryId, body.position);
        return { success: true as const, data: category };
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
        categoryId: t.String({ description: "Идентификатор категории" }),
      }),
      body: t.Object({
        position: t.Number({ description: "Новая позиция" }),
      }),
    }
  )

  /**
   * PATCH /categories/:categoryId/rename -- Переименование категории.
   *
   * Требует MANAGE_CATEGORIES.
   */
  .patch(
    "/categories/:categoryId/rename",
    async ({ params, body, headers }) => {
      try {
        const serverId = await getCategoryServerId(params.categoryId);
        if (!serverId) {
          return new Response(
            JSON.stringify({ success: false, message: "Категория не найдена", code: "CATEGORY_NOT_FOUND" }),
            { status: 404, headers: { "Content-Type": "application/json" } }
          );
        }

        await requireServerPermission(headers, serverId, Permissions.MANAGE_CATEGORIES);

        const category = await renameCategory(params.categoryId, body.name);
        return { success: true as const, data: category };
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
        categoryId: t.String({ description: "Идентификатор категории" }),
      }),
      body: t.Object({
        name: t.String({ minLength: 1, maxLength: 100, description: "Новое название категории" }),
      }),
    }
  );
