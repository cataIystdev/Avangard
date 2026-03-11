/**
 * Middleware проверки доступа к каналу
 *
 * Проверяет, имеет ли пользователь доступ к указанному каналу.
 * Использует @avangard/db для прямого обращения к PostgreSQL:
 * ищет канал и проверяет членство пользователя на его сервере.
 *
 * Прямое обращение к БД (вместо HTTP к core-service) снижает
 * латентность и исключает сетевые ошибки между сервисами.
 *
 * @module middleware/channel-access
 */

import { db, channels, serverMembers, eq, and } from "@avangard/db";
import { ChannelAccessDeniedError } from "../errors";

/**
 * Проверяет доступ пользователя к каналу.
 *
 * Алгоритм:
 * 1. Загружает канал по channelId для получения serverId
 * 2. Проверяет членство пользователя на этом сервере
 *
 * @param channelId - Идентификатор канала (UUID)
 * @param userId - Идентификатор пользователя (UUID)
 * @throws ChannelAccessDeniedError -- если канал не существует или пользователь не участник сервера
 */
export async function verifyChannelAccess(
  channelId: string,
  userId: string
): Promise<void> {
  /** Шаг 1: Загрузка канала для получения serverId */
  const [channel] = await db
    .select({ serverId: channels.serverId })
    .from(channels)
    .where(eq(channels.id, channelId))
    .limit(1);

  if (!channel) {
    throw new ChannelAccessDeniedError();
  }

  /** Шаг 2: Проверка членства пользователя на сервере */
  const [membership] = await db
    .select({ serverId: serverMembers.serverId })
    .from(serverMembers)
    .where(
      and(
        eq(serverMembers.serverId, channel.serverId),
        eq(serverMembers.userId, userId)
      )
    )
    .limit(1);

  if (!membership) {
    throw new ChannelAccessDeniedError();
  }
}
