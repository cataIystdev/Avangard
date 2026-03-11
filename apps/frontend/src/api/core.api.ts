/**
 * API клиент для Core Service
 *
 * Функции для запросов к core-service через API Gateway.
 * Используют настроенный Axios инстанс с JWT-интерсепторами.
 *
 * Маршруты проксируются: /api/v1/core/* -> core-service
 *
 * @module api/core
 */

import api from "./axios";
import type {
  ApiResponse,
  Server,
  ServerWithDetails,
  Channel,
  CreateServerBody,
  CreateChannelBody,
} from "@/types";

/**
 * Получение списка серверов текущего пользователя.
 *
 * @returns Массив серверов, в которых состоит пользователь
 */
export async function fetchServers(): Promise<ApiResponse<Server[]>> {
  const { data } = await api.get<ApiResponse<Server[]>>("/core/servers");
  return data;
}

/**
 * Получение детальной информации о сервере.
 * Возвращает сервер с массивами категорий и каналов.
 *
 * @param serverId - Идентификатор сервера
 * @returns Детальная информация о сервере
 */
export async function fetchServerDetails(
  serverId: string
): Promise<ApiResponse<ServerWithDetails>> {
  const { data } = await api.get<ApiResponse<ServerWithDetails>>(
    `/core/servers/${serverId}`
  );
  return data;
}

/**
 * Создание нового сервера.
 * Сервер создается с дефолтной структурой
 * (категория "General", каналы "general" и "Lounge").
 *
 * @param body - Данные для создания (название)
 * @returns Созданный сервер с категориями и каналами
 */
export async function createServerApi(
  body: CreateServerBody
): Promise<ApiResponse<ServerWithDetails>> {
  const { data } = await api.post<ApiResponse<ServerWithDetails>>(
    "/core/servers",
    body
  );
  return data;
}

/**
 * Создание нового канала на сервере.
 * Доступно только пользователям с ролью OWNER или ADMIN.
 *
 * @param serverId - Идентификатор сервера
 * @param body - Данные канала (название, тип, категория)
 * @returns Созданный канал
 */
export async function createChannelApi(
  serverId: string,
  body: CreateChannelBody
): Promise<ApiResponse<Channel>> {
  const { data } = await api.post<ApiResponse<Channel>>(
    `/core/servers/${serverId}/channels`,
    body
  );
  return data;
}

/** Тип участника сервера */
export interface ServerMember {
  userId: string;
  username: string;
  role: string;
  avatarUrl?: string | null;
  profileThemeSvg?: string | null;
}

/**
 * Получение списка участников сервера с username.
 *
 * @param serverId - Идентификатор сервера
 * @returns Массив участников
 */
export async function fetchServerMembers(
  serverId: string
): Promise<ApiResponse<ServerMember[]>> {
  const { data } = await api.get<ApiResponse<ServerMember[]>>(
    `/core/servers/${serverId}/members`
  );
  return data;
}

/**
 * Переименование канала.
 *
 * @param channelId - Идентификатор канала
 * @param name - Новое название
 */
export async function renameChannelApi(
  channelId: string,
  name: string
): Promise<ApiResponse<Channel>> {
  const { data } = await api.patch<ApiResponse<Channel>>(
    `/core/channels/${channelId}/rename`,
    { name }
  );
  return data;
}

/**
 * Обновление информации о сервере.
 *
 * @param serverId - Идентификатор сервера
 * @param name - Новое название сервера
 */
export async function updateServerApi(
  serverId: string,
  name: string
): Promise<ApiResponse<Server>> {
  const { data } = await api.patch<ApiResponse<Server>>(
    `/core/servers/${serverId}/update`,
    { name }
  );
  return data;
}
