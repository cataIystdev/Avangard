/**
 * API клиент для invite-ссылок
 *
 * Функции для создания invite, получения информации
 * и вступления на сервер по коду.
 *
 * @module api/invites
 */

import axios from "@/api/axios";

/** Данные invite-ссылки */
export interface InviteInfo {
  code: string;
  serverId: string;
  serverName: string;
  serverIcon: string | null;
  maxUses: number | null;
  uses: number;
  expiresAt: string | null;
}

/** Созданный invite */
export interface CreatedInvite {
  id: string;
  code: string;
  serverId: string;
  creatorId: string;
  maxUses: number | null;
  uses: number;
  expiresAt: string | null;
  createdAt: string;
}

/**
 * Создание invite-ссылки для сервера.
 * Требует авторизации (OWNER/ADMIN).
 */
export async function createInviteApi(serverId: string): Promise<CreatedInvite> {
  const { data } = await axios.post(`/core/servers/${serverId}/invites`);
  return data.data;
}

/**
 * Получение информации об invite по коду.
 * Публичный эндпоинт (авторизация не требуется).
 */
export async function getInviteInfoApi(code: string): Promise<InviteInfo> {
  const { data } = await axios.get(`/invites/${code}`);
  return data.data;
}

/**
 * Вступление на сервер по invite-коду.
 * Требует авторизации.
 */
export async function joinByInviteApi(code: string): Promise<{ id: string; name: string }> {
  const { data } = await axios.post(`/invites/${code}/join`);
  return data.data;
}
