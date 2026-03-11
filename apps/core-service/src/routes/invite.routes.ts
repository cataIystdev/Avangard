/**
 * Маршруты invite-ссылок
 *
 * Определяет REST API эндпоинты для работы с приглашениями:
 * создание invite, получение информации по коду, вступление на сервер.
 *
 * @module routes/invite
 */

import { Elysia, t } from "elysia";
import { createInvite, getInviteInfo, joinByInvite } from "../services/invite.service";
import { CoreError } from "../errors";
import { extractUserId } from "../middleware/auth.middleware";

/**
 * Elysia-плагин с маршрутами invite-ссылок.
 *
 * Эндпоинты:
 * - POST /servers/:serverId/invites — создание invite (OWNER/ADMIN)
 * - GET /invites/:code — информация об invite (публичный)
 * - POST /invites/:code/join — вступление по invite (авторизованный)
 */
export const inviteRoutes = new Elysia()
  /**
   * POST /servers/:serverId/invites — Создание invite-ссылки.
   *
   * Генерирует уникальный invite-код для сервера.
   * Доступно только OWNER и ADMIN.
   */
  .post(
    "/servers/:serverId/invites",
    async ({ params, headers }) => {
      try {
        const userId = extractUserId(headers);
        const invite = await createInvite(params.serverId, userId);
        return {
          success: true as const,
          data: invite,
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
   * GET /invites/:code — Информация об invite.
   *
   * Возвращает название сервера и статус invite.
   * Публичный эндпоинт (X-User-Id не требуется).
   */
  .get(
    "/invites/:code",
    async ({ params }) => {
      try {
        const info = await getInviteInfo(params.code);
        return {
          success: true as const,
          data: info,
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
        code: t.String({ description: "Invite-код" }),
      }),
    }
  )

  /**
   * POST /invites/:code/join — Вступление на сервер по invite.
   *
   * Добавляет авторизованного пользователя на сервер.
   * Проверяет валидность invite и отсутствие дубликата.
   */
  .post(
    "/invites/:code/join",
    async ({ params, headers }) => {
      try {
        const userId = extractUserId(headers);
        const server = await joinByInvite(params.code, userId);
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
        code: t.String({ description: "Invite-код" }),
      }),
    }
  );
