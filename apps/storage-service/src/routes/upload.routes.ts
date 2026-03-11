/**
 * Маршруты загрузки файлов
 *
 * Определяет REST API для загрузки аватаров и вложений сообщений.
 *
 * @module routes/upload
 */

import { Elysia, t } from "elysia";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";
import { s3Client, BUCKETS } from "../lib/s3";
import { config } from "../config";
import { sanitizeSvg, isSvg } from "../lib/svg-sanitizer";
import { FileValidationError, UploadError, StorageError } from "../errors";
import { HttpStatus, type FileUploadResponse } from "@avangard/types";

// 5 МБ
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
// 25 МБ
const MAX_ATTACHMENT_SIZE = 25 * 1024 * 1024;
// 2 МБ (для SVG тем)
const MAX_SVG_SIZE = 2 * 1024 * 1024;

const ALLOWED_AVATAR_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
];

/**
 * Получить расширение файла по MIME-типу.
 * Используется как фоллбэк, если оригинальное имя файла отсутствует.
 */
function getExtensionFromMime(mime: string): string {
  switch (mime) {
    case "image/jpeg": return ".jpg";
    case "image/png": return ".png";
    case "image/webp": return ".webp";
    case "image/svg+xml": return ".svg";
    default: return "";
  }
}

/**
 * Маршруты загрузки файлов.
 */
export const uploadRoutes = new Elysia({ prefix: "/upload" })
  .onError(({ error, set }) => {
    if (error instanceof StorageError) {
      set.status = error.statusCode;
      return {
        success: false,
        message: error.message,
        code: error.code,
      };
    }

    if (error.message?.includes("Validation")) {
      set.status = HttpStatus.BAD_REQUEST;
      return {
        success: false,
        message: "Ошибка валидации файла",
        code: "VALIDATION_ERROR",
      };
    }

    console.error("❌ Необработанная ошибка Storage Service:", error);
    set.status = HttpStatus.INTERNAL_SERVER_ERROR;
    return {
      success: false,
      message: "Внутренняя ошибка сервера",
      code: "INTERNAL_ERROR",
    };
  })

  /**
   * POST /upload/avatar — Загрузка аватара пользователя.
   */
  .post(
    "/avatar",
    async ({ body: { file } }): Promise<{ success: boolean; data: FileUploadResponse }> => {
      if (!file) {
        throw new FileValidationError("Файл не предоставлен");
      }

      if (file.size > MAX_AVATAR_SIZE) {
        throw new FileValidationError("Размер аватара превышает 5МБ");
      }

      if (!ALLOWED_AVATAR_MIMES.includes(file.type)) {
        throw new FileValidationError(
          "Разрешены только форматы JPEG, PNG, WEBP и SVG"
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const originalName = file.name;
      const extension =
        originalName && originalName.includes(".")
          ? originalName.substring(originalName.lastIndexOf("."))
          : getExtensionFromMime(file.type);
          
      const fileName = `${randomUUID()}${extension}`;

      try {
        await s3Client.send(
          new PutObjectCommand({
            Bucket: BUCKETS.AVATARS,
            Key: fileName,
            Body: buffer,
            ContentType: file.type,
            ContentDisposition: "inline", // Для отображения в браузере (не скачивания)
          })
        );
        
        // Создаём публичный URL. forcePathStyle означает url вида endpoint/bucket/key
        const publicUrl = `${config.s3.publicUrl}/${BUCKETS.AVATARS}/${fileName}`;

        const data: FileUploadResponse = {
          url: publicUrl,
          fileName,
          originalName,
          mimetype: file.type,
          size: file.size,
        };

        return { success: true, data };
      } catch (err) {
        console.error("S3 Upload Error:", err);
        throw new UploadError("Не удалось загрузить аватар в хранилище");
      }
    },
    {
      body: t.Object({
        file: t.File({ description: "Файл изображения" }),
      }),
      detail: {
        summary: "Загрузить аватар",
        tags: ["Storage"],
      },
    }
  )

  /**
   * POST /upload/attachment — Загрузка вложения для сообщения.
   */
  .post(
    "/attachment",
    async ({ body: { file } }): Promise<{ success: boolean; data: FileUploadResponse }> => {
      if (!file) {
        throw new FileValidationError("Файл не предоставлен");
      }

      if (file.size > MAX_ATTACHMENT_SIZE) {
        throw new FileValidationError("Размер вложения превышает 25МБ");
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const originalName = file.name || "attachment";
      const extension =
        originalName && originalName.includes(".")
          ? originalName.substring(originalName.lastIndexOf("."))
          : "";
          
      const fileName = `${randomUUID()}${extension}`;

      try {
        await s3Client.send(
          new PutObjectCommand({
            Bucket: BUCKETS.ATTACHMENTS,
            Key: fileName,
            Body: buffer,
            ContentType: file.type || "application/octet-stream",
            ContentDisposition: `attachment; filename="${encodeURIComponent(originalName)}"`,
          })
        );
        
        const publicUrl = `${config.s3.publicUrl}/${BUCKETS.ATTACHMENTS}/${fileName}`;

        const data: FileUploadResponse = {
          url: publicUrl,
          fileName,
          originalName,
          mimetype: file.type || "application/octet-stream",
          size: file.size,
        };

        return { success: true, data };
      } catch (err) {
        console.error("S3 Upload Error:", err);
        throw new UploadError("Не удалось загрузить файл в хранилище");
      }
    },
    {
      body: t.Object({
        file: t.File({ description: "Файл вложения (любой формат до 25МБ)" }),
      }),
      detail: {
        summary: "Загрузить вложение",
        tags: ["Storage"],
      },
    }
  )

  /**
   * POST /upload/svg — Загрузка безопасных кастомных иконок/тем с проверкой на XSS
   */
  .post(
    "/svg",
    async ({ body: { file } }): Promise<{ success: boolean; data: FileUploadResponse }> => {
      if (!file) {
        throw new FileValidationError("Файл не предоставлен");
      }

      if (file.size > MAX_SVG_SIZE) {
        throw new FileValidationError("Размер SVG превышает 2МБ");
      }

      if (file.type !== "image/svg+xml" && !file.name.endsWith(".svg")) {
        throw new FileValidationError("Разрешены только SVG файлы");
      }

      const rawContent = await file.text();
      
      if (!isSvg(rawContent)) {
        throw new FileValidationError("Файл не является валидным SVG");
      }

      // Очистка от скриптов (XSS)
      const cleanSvg = sanitizeSvg(rawContent);
      const buffer = Buffer.from(cleanSvg, "utf-8");
      
      const fileName = `${randomUUID()}.svg`;

      try {
        await s3Client.send(
          new PutObjectCommand({
            Bucket: BUCKETS.AVATARS, // Храним кастомные SVG там же, где аватары (публичный доступ)
            Key: fileName,
            Body: buffer,
            ContentType: "image/svg+xml",
            ContentDisposition: "inline",
          })
        );
        
        const publicUrl = `${config.s3.publicUrl}/${BUCKETS.AVATARS}/${fileName}`;

        const data: FileUploadResponse = {
          url: publicUrl,
          fileName,
          originalName: file.name || "custom-theme.svg",
          mimetype: "image/svg+xml",
          size: buffer.byteLength,
        };

        return { success: true, data };
      } catch (err) {
        console.error("S3 SVG Upload Error:", err);
        throw new UploadError("Не удалось загрузить SVG файл");
      }
    },
    {
      body: t.Object({
        file: t.File({ description: "Пользовательский SVG файл" }),
      }),
      detail: {
        summary: "Загрузить очищенный SVG",
        tags: ["Storage", "Customization"],
      },
    }
  );
