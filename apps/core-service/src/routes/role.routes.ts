/**
 * Маршруты управления ролями
 *
 * Определяет REST API эндпоинты для CRUD-операций с ролями
 * и назначения/снятия ролей участников сервера.
 *
 * Все эндпоинты требуют авторизации (X-User-Id) и проверяют
 * права вызывающего через RBAC middleware.
 *
 * @module routes/role
 */

import { Elysia, t } from "elysia";
import { Permissions } from "@avangard/types";
import {
  getRoles,
  createRole,
  updateRole,
  deleteRole,
  assignRole,
  removeRole,
} from "../services/role.service";
import { CoreError } from "../errors";
import { requireServerPermission, getCallerRoleContext } from "../middleware/permission.middleware";
import { extractUserId } from "../middleware/auth.middleware";

/**
 * Elysia-плагин с маршрутами ролей.
 *
 * Эндпоинты:
 * - GET    /servers/:serverId/roles            -- список ролей
 * - POST   /servers/:serverId/roles            -- создание роли
 * - PATCH  /servers/:serverId/roles/:roleId    -- обновление роли
 * - DELETE /servers/:serverId/roles/:roleId    -- удаление роли
 * - PUT    /servers/:serverId/members/:userId/roles/:roleId -- назначение
 * - DELETE /servers/:serverId/members/:userId/roles/:roleId -- снятие
 */
export const roleRoutes = new Elysia({ prefix: "/servers" })
  /**
   * GET /servers/:serverId/roles -- Список ролей сервера.
   *
   * Доступен всем участникам сервера.
   */
  .get(
    "/:serverId/roles",
    async ({ params, headers }) => {
      try {
        extractUserId(headers);
        const rolesList = await getRoles(params.serverId);
        return { success: true as const, data: rolesList };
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
    }
  )

  /**
   * POST /servers/:serverId/roles -- Создание новой роли.
   *
   * Требует право MANAGE_ROLES.
   */
  .post(
    "/:serverId/roles",
    async ({ params, body, headers }) => {
      try {
        await requireServerPermission(headers, params.serverId, Permissions.MANAGE_ROLES);
        const role = await createRole(
          params.serverId,
          body.name,
          body.permissions,
          body.color,
          body.isHoisted
        );
        return new Response(
          JSON.stringify({ success: true, data: role }),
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
        name: t.String({ minLength: 1, maxLength: 100, description: "Название роли" }),
        color: t.Optional(t.String({ description: "HEX-цвет роли" })),
        permissions: t.Optional(t.String({ description: "Битовая маска прав" })),
        isHoisted: t.Optional(t.Boolean({ description: "Отображать отдельно в списке" })),
      }),
    }
  )

  /**
   * PATCH /servers/:serverId/roles/:roleId -- Обновление роли.
   *
   * Требует MANAGE_ROLES. Нельзя редактировать роль выше своей.
   */
  .patch(
    "/:serverId/roles/:roleId",
    async ({ params, body, headers }) => {
      try {
        const ctx = await getCallerRoleContext(headers, params.serverId);
        /** Проверка права MANAGE_ROLES (если не владелец) */
        if (!ctx.isOwner) {
          await requireServerPermission(headers, params.serverId, Permissions.MANAGE_ROLES);
        }
        const role = await updateRole(
          params.serverId,
          params.roleId,
          ctx.highestPosition,
          ctx.isOwner,
          body
        );
        return { success: true as const, data: role };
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
        roleId: t.String({ description: "Идентификатор роли" }),
      }),
      body: t.Object({
        name: t.Optional(t.String({ minLength: 1, maxLength: 100 })),
        color: t.Optional(t.String()),
        permissions: t.Optional(t.String()),
        position: t.Optional(t.Number()),
        isHoisted: t.Optional(t.Boolean()),
      }),
    }
  )

  /**
   * DELETE /servers/:serverId/roles/:roleId -- Удаление роли.
   *
   * Требует MANAGE_ROLES. Нельзя удалить @everyone.
   */
  .delete(
    "/:serverId/roles/:roleId",
    async ({ params, headers }) => {
      try {
        const ctx = await getCallerRoleContext(headers, params.serverId);
        if (!ctx.isOwner) {
          await requireServerPermission(headers, params.serverId, Permissions.MANAGE_ROLES);
        }
        await deleteRole(params.serverId, params.roleId, ctx.highestPosition, ctx.isOwner);
        return { success: true as const, message: "Роль удалена" };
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
        roleId: t.String({ description: "Идентификатор роли" }),
      }),
    }
  )

  /**
   * PUT /servers/:serverId/members/:userId/roles/:roleId -- Назначение роли.
   *
   * Требует MANAGE_ROLES.
   */
  .put(
    "/:serverId/members/:userId/roles/:roleId",
    async ({ params, headers }) => {
      try {
        const ctx = await getCallerRoleContext(headers, params.serverId);
        if (!ctx.isOwner) {
          await requireServerPermission(headers, params.serverId, Permissions.MANAGE_ROLES);
        }
        await assignRole(
          params.serverId,
          params.userId,
          params.roleId,
          ctx.highestPosition,
          ctx.isOwner
        );
        return { success: true as const, message: "Роль назначена" };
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
        userId: t.String({ description: "Идентификатор пользователя" }),
        roleId: t.String({ description: "Идентификатор роли" }),
      }),
    }
  )

  /**
   * DELETE /servers/:serverId/members/:userId/roles/:roleId -- Снятие роли.
   *
   * Требует MANAGE_ROLES.
   */
  .delete(
    "/:serverId/members/:userId/roles/:roleId",
    async ({ params, headers }) => {
      try {
        const ctx = await getCallerRoleContext(headers, params.serverId);
        if (!ctx.isOwner) {
          await requireServerPermission(headers, params.serverId, Permissions.MANAGE_ROLES);
        }
        await removeRole(
          params.serverId,
          params.userId,
          params.roleId,
          ctx.highestPosition,
          ctx.isOwner
        );
        return { success: true as const, message: "Роль снята" };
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
        userId: t.String({ description: "Идентификатор пользователя" }),
        roleId: t.String({ description: "Идентификатор роли" }),
      }),
    }
  );
