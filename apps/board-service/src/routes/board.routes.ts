/**
 * Маршруты Kanban-досок
 *
 * Определяет REST API эндпоинты для работы с досками.
 * Доступно только участникам сервера.
 *
 * @module routes/board
 */

import { Elysia, t } from "elysia";
import { isServerMember, computeServerPermissions } from "../services/access.service";
import { createBoard, getServerBoards, getBoardDetails, deleteBoard, getBoardServerId } from "../services/board.service";
import { BoardError, ForbiddenError, NotFoundError } from "../errors";
import { extractUserId } from "../utils/auth";
import { HttpStatus, Permissions, hasPermission } from "@avangard/types";

export const boardRoutes = new Elysia({ prefix: "/boards" })
  /**
   * POST /boards -- Создание доски на сервере.
   */
  .post(
    "/",
    async ({ body, headers }) => {
      const userId = extractUserId(headers);
      const isMember = await isServerMember(body.serverId, userId);

      if (!isMember) {
        throw new ForbiddenError("Доступ запрещен: вы не являетесь участником сервера");
      }

      /** RBAC: проверка MANAGE_CHANNELS для создания доски */
      const perms = await computeServerPermissions(body.serverId, userId);
      if (!hasPermission(perms, Permissions.MANAGE_CHANNELS)) {
        throw new ForbiddenError("Недостаточно прав для создания доски");
      }

      const board = await createBoard(body.serverId, body.name);
      return { success: true, data: board };
    },
    {
      body: t.Object({
        serverId: t.String({ description: "Идентификатор сервера" }),
        name: t.String({ minLength: 1, maxLength: 100, description: "Название доски" }),
      }),
    }
  )

  /**
   * GET /boards -- Получение списка досок сервера.
   */
  .get(
    "/",
    async ({ query, headers }) => {
      const userId = extractUserId(headers);
      const isMember = await isServerMember(query.serverId, userId);

      if (!isMember) {
        throw new ForbiddenError("Доступ запрещен: вы не являетесь участником сервера");
      }

      const boards = await getServerBoards(query.serverId);
      return { success: true, data: boards };
    },
    {
      query: t.Object({
        serverId: t.String({ description: "Идентификатор сервера" }),
      }),
    }
  )

  /**
   * GET /boards/:boardId -- Получение полной структуры доски.
   */
  .get(
    "/:boardId",
    async ({ params, headers }) => {
      const userId = extractUserId(headers);
      const serverId = await getBoardServerId(params.boardId);

      if (!serverId) {
        throw new NotFoundError("Доска не найдена");
      }

      const isMember = await isServerMember(serverId, userId);
      if (!isMember) {
        throw new ForbiddenError("Доступ запрещен");
      }

      const board = await getBoardDetails(params.boardId);
      return { success: true, data: board };
    },
    {
      params: t.Object({
        boardId: t.String({ description: "Идентификатор доски" }),
      }),
    }
  )

  /**
   * DELETE /boards/:boardId -- Удаление доски.
   */
  .delete(
    "/:boardId",
    async ({ params, headers }) => {
      const userId = extractUserId(headers);
      const serverId = await getBoardServerId(params.boardId);

      if (!serverId) {
        throw new NotFoundError("Доска не найдена");
      }

      const isMember = await isServerMember(serverId, userId);
      if (!isMember) {
        throw new ForbiddenError("Доступ запрещен");
      }

      /** RBAC: проверка MANAGE_CHANNELS для удаления доски */
      const perms = await computeServerPermissions(serverId, userId);
      if (!hasPermission(perms, Permissions.MANAGE_CHANNELS)) {
        throw new ForbiddenError("Недостаточно прав для удаления доски");
      }

      await deleteBoard(params.boardId);
      return { success: true, message: "Доска удалена" };
    },
    {
      params: t.Object({
        boardId: t.String({ description: "Идентификатор доски" }),
      }),
    }
  );
