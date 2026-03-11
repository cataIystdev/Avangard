/**
 * Маршруты колонок Kanban-досок
 *
 * @module routes/column
 */

import { Elysia, t } from "elysia";
import { isServerMember } from "../services/access.service";
import { getBoardServerId } from "../services/board.service";
import { createColumn, updateColumn, deleteColumn } from "../services/column.service";
import { ForbiddenError, NotFoundError } from "../errors";
import { extractUserId } from "../utils/auth";
import { HttpStatus } from "@avangard/types";

export const columnRoutes = new Elysia({ prefix: "/boards/:boardId/columns" })
  /** Middlewre для проверки доступа к доске */
  .derive(async ({ params, headers }) => {
    const userId = extractUserId(headers);
    const serverId = await getBoardServerId(params.boardId);

    if (!serverId) {
      throw new NotFoundError("Доска не найдена");
    }

    const isMember = await isServerMember(serverId, userId);
    if (!isMember) {
      throw new ForbiddenError("Доступ запрещен");
    }

    return { serverId };
  })

  /**
   * POST /boards/:boardId/columns -- Создать колонку
   */
  .post(
    "/",
    async ({ params, body, serverId }) => {
      const column = await createColumn(params.boardId, serverId, body.name, body.position);
      return { success: true, data: column };
    },
    {
      params: t.Object({ boardId: t.String() }),
      body: t.Object({
        name: t.String({ minLength: 1, maxLength: 100 }),
        position: t.Optional(t.Number()),
      }),
    }
  )

  /**
   * PATCH /boards/:boardId/columns/:columnId -- Обновить колонку
   */
  .patch(
    "/:columnId",
    async ({ params, body, serverId }) => {
      const column = await updateColumn(params.columnId, serverId, params.boardId, {
        name: body.name,
        position: body.position,
      });
      return { success: true, data: column };
    },
    {
      params: t.Object({ boardId: t.String(), columnId: t.String() }),
      body: t.Object({
        name: t.Optional(t.String({ minLength: 1, maxLength: 100 })),
        position: t.Optional(t.Number()),
      }),
    }
  )

  /**
   * DELETE /boards/:boardId/columns/:columnId -- Удалить колонку
   */
  .delete(
    "/:columnId",
    async ({ params, serverId }) => {
      await deleteColumn(params.columnId, serverId, params.boardId);
      return { success: true, message: "Колонка удалена" };
    },
    {
      params: t.Object({ boardId: t.String(), columnId: t.String() }),
    }
  );
