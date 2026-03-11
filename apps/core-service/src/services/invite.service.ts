/**
 * Бизнес-логика invite-ссылок
 *
 * Содержит функции для создания, получения и использования
 * invite-ссылок на серверы.
 *
 * @module services/invite
 */

import { db, serverInvites, serverMembers, servers, roles, memberRoles, eq, and } from "@avangard/db";
import {
  InviteNotFoundError,
  InviteExpiredError,
  AlreadyAMemberError,
  ForbiddenError,
} from "../errors";
import { Permissions, hasPermission } from "@avangard/types";
import { computeServerPermissions } from "../utils/permission-calculator";

/**
 * Генерация случайного invite-кода (8 символов, URL-safe).
 *
 * Использует crypto.getRandomValues для криптостойкой генерации.
 */
function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

/**
 * Создание invite-ссылки для сервера.
 *
 * Требует разрешение CREATE_INSTANT_INVITE.
 *
 * @param serverId - ID сервера
 * @param creatorId - ID создателя
 * @param options - Опции (maxUses, expiresAt)
 * @returns Созданный invite с кодом
 */
export async function createInvite(
  serverId: string,
  creatorId: string,
  options?: { maxUses?: number; expiresInHours?: number }
) {
  /** RBAC: проверка CREATE_INSTANT_INVITE */
  const permissions = await computeServerPermissions(serverId, creatorId);
  if (!hasPermission(permissions, Permissions.CREATE_INSTANT_INVITE)) {
    throw new ForbiddenError("Недостаточно прав для создания приглашений");
  }

  const code = generateInviteCode();
  const expiresAt = options?.expiresInHours
    ? new Date(Date.now() + options.expiresInHours * 60 * 60 * 1000)
    : null;

  const [invite] = await db
    .insert(serverInvites)
    .values({
      code,
      serverId,
      creatorId,
      maxUses: options?.maxUses ?? null,
      expiresAt,
    })
    .returning();

  return invite;
}

/**
 * Получение информации об invite по коду.
 *
 * Возвращает код, название сервера и валидность.
 * НЕ требует авторизации (публичный эндпоинт).
 *
 * @param code - Invite-код
 * @returns Информация об invite
 */
export async function getInviteInfo(code: string) {
  const result = await db
    .select({
      code: serverInvites.code,
      serverId: serverInvites.serverId,
      serverName: servers.name,
      serverIcon: servers.iconUrl,
      maxUses: serverInvites.maxUses,
      uses: serverInvites.uses,
      expiresAt: serverInvites.expiresAt,
    })
    .from(serverInvites)
    .innerJoin(servers, eq(serverInvites.serverId, servers.id))
    .where(eq(serverInvites.code, code))
    .limit(1);

  if (result.length === 0) {
    throw new InviteNotFoundError();
  }

  const invite = result[0];

  /** Проверка срока действия */
  if (invite.expiresAt && new Date(invite.expiresAt) < new Date()) {
    throw new InviteExpiredError("Срок действия приглашения истёк");
  }

  /** Проверка лимита использований */
  if (invite.maxUses !== null && invite.uses >= invite.maxUses) {
    throw new InviteExpiredError("Лимит использований приглашения исчерпан");
  }

  return invite;
}

/**
 * Вступление на сервер по invite-коду.
 *
 * Проверяет валидность invite, отсутствие дубликата,
 * добавляет пользователя как MEMBER и инкрементирует счётчик.
 *
 * @param code - Invite-код
 * @param userId - ID пользователя
 * @returns Данные сервера
 */
export async function joinByInvite(code: string, userId: string) {
  /** Получение и валидация invite */
  const inviteResult = await db
    .select()
    .from(serverInvites)
    .where(eq(serverInvites.code, code))
    .limit(1);

  if (inviteResult.length === 0) {
    throw new InviteNotFoundError();
  }

  const invite = inviteResult[0];

  /** Проверка срока действия */
  if (invite.expiresAt && new Date(invite.expiresAt) < new Date()) {
    throw new InviteExpiredError("Срок действия приглашения истёк");
  }

  /** Проверка лимита использований */
  if (invite.maxUses !== null && invite.uses >= invite.maxUses) {
    throw new InviteExpiredError("Лимит использований приглашения исчерпан");
  }

  /** Проверка: пользователь уже на сервере? */
  const existingMember = await db
    .select()
    .from(serverMembers)
    .where(
      and(
        eq(serverMembers.serverId, invite.serverId),
        eq(serverMembers.userId, userId)
      )
    )
    .limit(1);

  if (existingMember.length > 0) {
    throw new AlreadyAMemberError();
  }

  /** Добавление пользователя на сервер как MEMBER */
  await db.insert(serverMembers).values({
    userId,
    serverId: invite.serverId,
    role: "MEMBER",
  });

  /** Авто-назначение роли @member (position=0) новому участнику */
  const [memberRole] = await db
    .select({ id: roles.id })
    .from(roles)
    .where(
      and(
        eq(roles.serverId, invite.serverId),
        eq(roles.position, 0)
      )
    )
    .limit(1);

  if (memberRole) {
    await db.insert(memberRoles).values({
      userId,
      serverId: invite.serverId,
      roleId: memberRole.id,
    });
  }

  /** Инкремент счётчика использований */
  await db
    .update(serverInvites)
    .set({ uses: invite.uses + 1 })
    .where(eq(serverInvites.id, invite.id));

  /** Получение данных сервера для ответа */
  const [server] = await db
    .select({ id: servers.id, name: servers.name })
    .from(servers)
    .where(eq(servers.id, invite.serverId))
    .limit(1);

  return server;
}
