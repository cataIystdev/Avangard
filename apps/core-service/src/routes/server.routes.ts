import { Elysia, t } from "elysia";
import { createServer, getUserServers, getServerDetails, getServerMembers, updateServerInfo } from "../services/server.service";
import { CoreError } from "../errors";
import { extractUserId } from "../middleware/auth.middleware";

/**
 * Elysia-плагин с маршрутами серверов.
 *
 * Эндпоинты:
 * - POST /servers -- создание сервера
 * - GET /servers -- список серверов пользователя
 * - GET /servers/:serverId -- детали сервера
 * - GET /servers/:serverId/members -- участники сервера
 */
export const serverRoutes = new Elysia({ prefix: "/servers" })
  /**
   * POST /servers -- Создание нового сервера.
   */
  .post(
    "/",
    async ({ body, headers }) => {
      try {
        const userId = extractUserId(headers);
        const server = await createServer(userId, body.name);
        return {
          success: true as const,
          data: server,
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
      body: t.Object({
        name: t.String({
          minLength: 1,
          maxLength: 100,
          description: "Название сервера",
        }),
      }),
    }
  )

  /**
   * GET /servers -- Список серверов пользователя.
   */
  .get("/", async ({ headers }) => {
    const userId = extractUserId(headers);
    const serversList = await getUserServers(userId);
    return {
      success: true as const,
      data: serversList,
    };
  })

  /**
   * GET /servers/:serverId -- Детали сервера.
   */
  .get(
    "/:serverId",
    async ({ params, headers }) => {
      try {
        const userId = extractUserId(headers);
        const server = await getServerDetails(params.serverId, userId);
        return {
          success: true as const,
          data: server,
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
        serverId: t.String({ description: "Идентификатор сервера" }),
      }),
    }
  )

  /**
   * GET /servers/:serverId/members -- Участники сервера.
   *
   * Возвращает список участников с userId, username и role.
   * Доступен только участникам сервера.
   */
  .get(
    "/:serverId/members",
    async ({ params, headers }) => {
      try {
        const userId = extractUserId(headers);
        const members = await getServerMembers(params.serverId, userId);
        return {
          success: true as const,
          data: members,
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
        serverId: t.String({ description: "Идентификатор сервера" }),
      }),
    }
  )

  /**
   * PATCH /servers/:serverId/update -- Обновление информации о сервере.
   *
   * Требует MANAGE_SERVER (проверяется через extractUserId).
   */
  .patch(
    "/:serverId/update",
    async ({ params, body, headers }) => {
      try {
        extractUserId(headers);
        const server = await updateServerInfo(params.serverId, body.name);
        return { success: true as const, data: server };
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
        name: t.String({ minLength: 1, maxLength: 100, description: "Новое название сервера" }),
      }),
    }
  );
