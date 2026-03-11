/**
 * Типы для сервиса Storage (Phase 4)
 *
 * @module types/storage
 */

/**
 * Ответ при успешной загрузке файла.
 */
export interface FileUploadResponse {
  /** Прямой URL загруженного файла в MinIO */
  url: string;
  /** Внутреннее имя файла (UUID + расширение) */
  fileName: string;
  /** Оригинальное имя файла (только для вложений) */
  originalName?: string;
  /** MIME-тип загруженного файла */
  mimetype: string;
  /** Размер файла в байтах */
  size: number;
}
