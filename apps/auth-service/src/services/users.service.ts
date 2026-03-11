/**
 * Управление пользователями
 *
 * @module services/users
 */

import { db, users, eq } from "@avangard/db";
import type { IUserPublic } from "@avangard/types";
import { NotFoundError } from "../errors";

/**
 * Обновление профиля пользователя.
 *
 * @param userId ID пользователя
 * @param updates Поля для обновления (аватар, тема)
 * @returns Обновленный профиль
 */
export async function updateProfile(
  userId: string,
  updates: { avatarUrl?: string | null; profileThemeSvg?: string | null }
): Promise<IUserPublic> {
  const [updatedUser] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, userId))
    .returning();

  if (!updatedUser) {
    throw new NotFoundError("Пользователь не найден");
  }

  return {
    id: updatedUser.id,
    username: updatedUser.username,
    email: updatedUser.email,
    avatarUrl: updatedUser.avatarUrl,
    profileThemeSvg: updatedUser.profileThemeSvg,
    createdAt: updatedUser.createdAt,
  };
}
