/**
 * Маршруты пользователя
 *
 * REST API для управления профилем пользователя.
 *
 * @module routes/users
 */

import { Elysia, t } from "elysia";
import { updateProfile } from "../services/users.service";
import { HttpStatus } from "@avangard/types";

export const usersRoutes = new Elysia({ prefix: "/users" })
  /**
   * PATCH /users/me
   *
   * Обновляет профиль текущего пользователя.
   * На данном этапе поддерживает обновление avatarUrl и profileThemeSvg.
   */
  .patch(
    "/me",
    async ({ headers, body, set }) => {
      const userId = headers["x-user-id"];
      
      if (!userId) {
        set.status = HttpStatus.UNAUTHORIZED;
        return { success: false, message: "Не авторизован", code: "UNAUTHORIZED" };
      }

      const updatedUser = await updateProfile(userId as string, {
        avatarUrl: body.avatarUrl,
        profileThemeSvg: body.profileThemeSvg,
      });

      return {
        success: true,
        data: {
          user: updatedUser,
        },
      };
    },
    {
      body: t.Object({
        avatarUrl: t.Optional(t.Union([
          t.String({ format: "uri", description: "Прямая ссылка на аватар" }),
          t.Null(),
        ])),
        profileThemeSvg: t.Optional(t.Union([
          t.String({ format: "uri", description: "Прямая ссылка на кастомную SVG тему" }),
          t.Null(),
        ])),
      }),
      detail: {
        summary: "Обновить профиль (аватар, тема)",
        tags: ["Users"],
      },
    }
  );
