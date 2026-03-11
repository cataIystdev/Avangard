/**
 * API клиент для Storage Service
 *
 * Функции для загрузки файлов (аватары, вложения) через API Gateway.
 * Маршруты проксируются: /api/v1/storage/* -> storage-service
 *
 * @module api/storage
 */

import api from "./axios";
import type { ApiResponse } from "@/types";

/** Ответ от storage-service при загрузке файла */
export interface FileUploadResponse {
  /** Публичный URL загруженного файла */
  url: string;
  /** Имя файла в хранилище */
  fileName: string;
  /** Оригинальное имя файла */
  originalName: string;
  /** MIME-тип файла */
  mimetype: string;
  /** Размер файла в байтах */
  size: number;
}

/**
 * Загрузка аватара пользователя.
 *
 * Отправляет файл как multipart/form-data на storage-service.
 * Допустимые форматы: JPEG, PNG, WEBP, SVG. Максимум 5МБ.
 *
 * @param file - Файл изображения
 * @returns URL загруженного аватара и метаданные
 */
export async function uploadAvatar(
  file: File
): Promise<ApiResponse<FileUploadResponse>> {
  const formData = new FormData();
  formData.append("file", file);

  const { data } = await api.post<ApiResponse<FileUploadResponse>>(
    "/storage/upload/avatar",
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );
  return data;
}

/**
 * Загрузка вложения для сообщения.
 *
 * Отправляет файл как multipart/form-data на storage-service.
 * Допустимы любые форматы до 25МБ.
 *
 * @param file - Файл вложения
 * @returns URL загруженного файла и метаданные
 */
export async function uploadAttachment(
  file: File
): Promise<ApiResponse<FileUploadResponse>> {
  const formData = new FormData();
  formData.append("file", file);

  const { data } = await api.post<ApiResponse<FileUploadResponse>>(
    "/storage/upload/attachment",
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );
  return data;
}
