/**
 * Сервис проверки доступа к голосовому каналу
 *
 * Проверяет, что:
 * 1. Канал существует в базе данных
 * 2. Канал имеет тип VOICE
 * 3. Пользователь является участником сервера, к которому привязан канал
 *
 * Использует Drizzle ORM через пакет @avangard/db для работы с PostgreSQL.
 *
 * @module services/channel-access
 */

import { db, channels, serverMembers, eq, and } from "@avangard/db";

/**
 * Результат проверки доступа к голосовому каналу.
 */
export interface ChannelAccessResult {
  /** Есть ли у пользователя доступ */
  hasAccess: boolean;

  /** Найденный канал (если существует) */
  channel: {
    id: string;
    serverId: string;
    type: string;
    name: string;
  } | null;

  /** Причина отказа (для формирования ошибки) */
  reason?: "NOT_FOUND" | "INVALID_TYPE" | "NO_MEMBERSHIP";
}

/**
 * Проверяет доступ пользователя к голосовому каналу.
 *
 * Алгоритм:
 * 1. Поиск канала по ID
 * 2. Проверка типа канала (должен быть VOICE)
 * 3. Проверка членства пользователя на сервере канала
 *
 * @param channelId - Идентификатор канала (UUID)
 * @param userId - Идентификатор пользователя (UUID)
 * @returns Результат проверки доступа
 */
export async function checkVoiceChannelAccess(
  channelId: string,
  userId: string
): Promise<ChannelAccessResult> {
  /** Шаг 1: поиск канала */
  const [channel] = await db
    .select({
      id: channels.id,
      serverId: channels.serverId,
      type: channels.type,
      name: channels.name,
    })
    .from(channels)
    .where(eq(channels.id, channelId))
    .limit(1);

  if (!channel) {
    return { hasAccess: false, channel: null, reason: "NOT_FOUND" };
  }

  /** Шаг 2: проверка типа канала */
  if (channel.type !== "VOICE") {
    return { hasAccess: false, channel, reason: "INVALID_TYPE" };
  }

  /** Шаг 3: проверка членства на сервере */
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

  if (!member) {
    return { hasAccess: false, channel, reason: "NO_MEMBERSHIP" };
  }

  return { hasAccess: true, channel };
}
