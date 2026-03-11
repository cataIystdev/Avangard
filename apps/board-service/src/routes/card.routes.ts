/**
 * Маршруты карточек Kanban-досок
 *
 * Включает эндпоинт POST /move для drag-and-drop.
 *
 * @module routes/card
 */

import { Elysia, t } from "elysia";
import { isServerMember } from "../services/access.service";
import { getBoardServerId } from "../services/board.service";
import { createCard, updateCard, deleteCard, moveCard } from "../services/card.service";
import { ForbiddenError, NotFoundError } from "../errors";
import { extractUserId } from "../utils/auth";
import { HttpStatus } from "@avangard/types";

export const cardRoutes = new Elysia({ prefix: "/boards/:boardId" })
  /** Middlewre для проверки доступа к доске (аналогично колонкам) */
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
   * POST /boards/:boardId/cards -- Создать карточку
   * Обратите внимание: columnId передается в body
   */
  .post(
    "/cards",
    async ({ params, body, serverId }) => {
      const card = await createCard(
        body.columnId,
        serverId,
        params.boardId,
        body.title,
        body.description,
        body.assigneeId
      );
      return { success: true, data: card };
    },
    {
      params: t.Object({ boardId: t.String() }),
      body: t.Object({
        columnId: t.String(),
        title: t.String({ minLength: 1, maxLength: 200 }),
        description: t.Optional(t.String()),
        assigneeId: t.Optional(t.String()),
      }),
    }
  )

  /**
   * PATCH /boards/:boardId/cards/:cardId -- Обновить карточку (контент)
   */
  .patch(
    "/cards/:cardId",
    async ({ params, body, serverId }) => {
      const card = await updateCard(params.cardId, serverId, params.boardId, {
        title: body.title,
        description: body.description,
        assigneeId: body.assigneeId,
      });
      return { success: true, data: card };
    },
    {
      params: t.Object({ boardId: t.String(), cardId: t.String() }),
      body: t.Object({
        title: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
        description: t.Optional(t.Union([t.String(), t.Null()])),
        assigneeId: t.Optional(t.Union([t.String(), t.Null()])),
      }),
    }
  )

  /**
   * POST /boards/:boardId/cards/:cardId/move -- Переместить карточку (drag-and-drop)
   */
  .post(
    "/cards/:cardId/move",
    async ({ params, body, serverId }) => {
      const card = await moveCard(
        params.cardId,
        serverId,
        params.boardId,
        body.newColumnId,
        body.newPosition
      );
      return { success: true, data: card };
    },
    {
      params: t.Object({ boardId: t.String(), cardId: t.String() }),
      body: t.Object({
        newColumnId: t.String(),
        newPosition: t.Number(),
      }),
    }
  )

  /**
   * DELETE /boards/:boardId/cards/:cardId -- Удалить карточку
   */
  .delete(
    "/cards/:cardId",
    async ({ params, serverId }) => {
      await deleteCard(params.cardId, serverId, params.boardId);
      return { success: true, message: "Карточка удалена" };
    },
    {
      params: t.Object({ boardId: t.String(), cardId: t.String() }),
    }
  );
