/**
 * API клиент для операций с категориями
 *
 * Функции для запросов к core-service через API Gateway:
 * создание/удаление категорий, управление overwrites,
 * перемещение каналов.
 *
 * @module api/category
 */

import api from "./axios";
import type { ApiResponse, Category, Channel, IOverwrite } from "@/types";

/**
 * Создание новой категории на сервере.
 *
 * @param serverId - Идентификатор сервера
 * @param name - Название категории (1-100 символов)
 * @returns Созданная категория
 */
export async function createCategoryApi(
  serverId: string,
  name: string
): Promise<ApiResponse<Category>> {
  const { data } = await api.post<ApiResponse<Category>>(
    `/core/servers/${serverId}/categories`,
    { name }
  );
  return data;
}

/**
 * Удаление категории.
 *
 * Каналы из удаляемой категории переводятся в uncategorized.
 *
 * @param categoryId - Идентификатор категории
 */
export async function deleteCategoryApi(
  categoryId: string
): Promise<ApiResponse<{ message: string }>> {
  const { data } = await api.delete<ApiResponse<{ message: string }>>(
    `/core/categories/${categoryId}`
  );
  return data;
}

/**
 * Получение списка overwrites для категории.
 *
 * @param categoryId - Идентификатор категории
 * @returns Массив переопределений
 */
export async function fetchCategoryOverwrites(
  categoryId: string
): Promise<ApiResponse<IOverwrite[]>> {
  const { data } = await api.get<ApiResponse<IOverwrite[]>>(
    `/core/categories/${categoryId}/overwrites`
  );
  return data;
}

/**
 * Создание или обновление переопределения прав для категории.
 *
 * @param categoryId - Идентификатор категории
 * @param body - Данные переопределения
 * @returns Созданное/обновлённое переопределение
 */
export async function upsertCategoryOverwriteApi(
  categoryId: string,
  body: {
    subjectId: string;
    subjectType: "ROLE" | "MEMBER";
    allow: string;
    deny: string;
  }
): Promise<ApiResponse<IOverwrite>> {
  const { data } = await api.put<ApiResponse<IOverwrite>>(
    `/core/categories/${categoryId}/overwrites`,
    body
  );
  return data;
}

/**
 * Удаление переопределения прав для категории.
 *
 * @param categoryId - Идентификатор категории
 * @param subjectId - Идентификатор субъекта (роли или участника)
 */
export async function deleteCategoryOverwriteApi(
  categoryId: string,
  subjectId: string
): Promise<ApiResponse<{ message: string }>> {
  const { data } = await api.delete<ApiResponse<{ message: string }>>(
    `/core/categories/${categoryId}/overwrites/${subjectId}`
  );
  return data;
}

/**
 * Перемещение канала в другую категорию.
 *
 * @param channelId - Идентификатор канала
 * @param categoryId - Новая категория (null для uncategorized)
 * @param position - Новая позиция
 * @returns Обновлённый канал
 */
export async function moveChannelApi(
  channelId: string,
  categoryId: string | null,
  position: number
): Promise<ApiResponse<Channel>> {
  const { data } = await api.patch<ApiResponse<Channel>>(
    `/core/channels/${channelId}/move`,
    { categoryId, position }
  );
  return data;
}

/**
 * Изменение позиции категории.
 *
 * @param categoryId - Идентификатор категории
 * @param position - Новая позиция
 * @returns Обновлённая категория
 */
export async function reorderCategoryApi(
  categoryId: string,
  position: number
): Promise<ApiResponse<Category>> {
  const { data } = await api.patch<ApiResponse<Category>>(
    `/core/categories/${categoryId}/position`,
    { position }
  );
  return data;
}

/**
 * Переименование категории.
 *
 * @param categoryId - Идентификатор категории
 * @param name - Новое название
 */
export async function renameCategoryApi(
  categoryId: string,
  name: string
): Promise<ApiResponse<Category>> {
  const { data } = await api.patch<ApiResponse<Category>>(
    `/core/categories/${categoryId}/rename`,
    { name }
  );
  return data;
}
