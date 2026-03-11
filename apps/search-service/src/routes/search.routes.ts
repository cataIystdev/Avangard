/**
 * Маршруты полнотекстового поиска
 *
 * Определяет REST API для поиска сообщений по каналам.
 * Интегрируется с `@avangard/db` для проверки прав доступа.
 *
 * @module routes/search
 */

import { Elysia, t } from "elysia";
import { db, serverMembers, channels, eq, and } from "@avangard/db";
import { searchMessages } from "../lib/elasticsearch";
import { SearchError, ForbiddenError, ElasticUnavailableError } from "../errors";
import { HttpStatus } from "@avangard/types";

/**
 * Утилита для проверки прав пользователя на просмотр канала.
 * Пользователь имеет право, если:
 * 1. Канал существует
 * 2. Пользователь является участником сервера, к которому привязан канал
 *
 * @param channelId ID канала
 * @param userId ID пользователя
 * @returns boolean
 */
async function checkChannelAccess(channelId: string, userId: string): Promise<boolean> {
  // Получаем канал и его server_id
  const [channel] = await db
    .select({ serverId: channels.serverId })
    .from(channels)
    .where(eq(channels.id, channelId))
    .limit(1);

  if (!channel) {
    return false; // Канал не найден
  }

  // Проверяем членство на сервере
  const [member] = await db
    .select({ serverId: serverMembers.serverId })
    .from(serverMembers)
    .where(
      and(
        eq(serverMembers.serverId, channel.serverId),
        eq(serverMembers.userId, userId)
      )
    )
    .limit(1);

  return !!member;
}

export const searchRoutes = new Elysia({ prefix: "/search" })
  .onError(({ code, error, set }) => {
    if (code === "VALIDATION") {
      set.status = HttpStatus.BAD_REQUEST;
      return {
        success: false,
        message: "Ошибка валидации запроса",
        code: "VALIDATION_ERROR",
        details: error.all,
      };
    }

    if (error instanceof Error && 'code' in error && error.code === "SEARCH_UNAVAILABLE") {
      set.status = HttpStatus.SERVICE_UNAVAILABLE ?? 503;
      return {
        success: false,
        message: error.message,
        code: error.code,
      };
    }

    if (error instanceof SearchError) {
      set.status = error.statusCode;
      return {
        success: false,
        message: error.message,
        code: error.code,
      };
    }

    console.error("❌ Необработанная ошибка Search Service:", error);
    set.status = HttpStatus.INTERNAL_SERVER_ERROR;
    return {
      success: false,
      message: "Внутренняя ошибка сервера поиска",
      code: "INTERNAL_ERROR",
    };
  })

  /**
   * GET /search/channels/:channelId
   *
   * Поиск сообщений в конкретном канале.
   * Обязательно проверяет наличие заголовка X-User-Id (от API Gateway)
   * и права в БД.
   */
  .get(
    "/channels/:channelId",
    async ({ params: { channelId }, query: { q, limit }, headers, set }) => {
      const userId = headers["x-user-id"];

      if (!userId) {
        throw new ForbiddenError("Отсутствует идентификатор пользователя");
      }

      // Проверяем валидность UUID перед походом в БД
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(channelId)) {
        set.status = HttpStatus.BAD_REQUEST;
        return {
          success: false,
          message: "Некорректный ID канала",
          code: "VALIDATION_ERROR",
        };
      }

      // Проверка прав доступа в БД (PostgreSQL)
      const hasAccess = await checkChannelAccess(channelId, userId);
      if (!hasAccess) {
        throw new ForbiddenError("Нет доступа к сообщениям этого канала");
      }

      try {
        const searchLimit = limit ? parseInt(limit, 10) : 20;
        const result = await searchMessages(channelId, q, searchLimit);
        
        return {
          success: true,
          data: result.hits,
          totalCount: result.total,
        };
      } catch (err) {
        throw new ElasticUnavailableError();
      }
    },
    {
      params: t.Object({
        channelId: t.String({ description: "ID канала" }),
      }),
      query: t.Object({
        q: t.String({ minLength: 1, description: "Поисковый запрос" }),
        limit: t.Optional(t.String({ description: "Лимит (по умолчанию 20)" })),
      }),
      detail: {
        summary: "Поиск сообщений",
        tags: ["Search"],
      },
    }
  );
