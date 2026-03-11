/**
 * Иерархия ошибок Storage Service
 *
 * @module errors
 */

import { HttpStatus } from "@avangard/types";

/**
 * Базовый класс для всех бизнес-ошибок Storage Service.
 */
export class StorageError extends Error {
  public readonly statusCode: HttpStatus;
  public readonly code: string;

  constructor(message: string, statusCode: HttpStatus, code: string) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Ошибка валидации файла (размер, тип и т.д.).
 */
export class FileValidationError extends StorageError {
  constructor(message: string) {
    super(message, HttpStatus.BAD_REQUEST, "INVALID_FILE");
  }
}

/**
 * Ошибка загрузки файла в S3.
 */
export class UploadError extends StorageError {
  constructor(message: string = "Ошибка при загрузке файла") {
    super(message, HttpStatus.INTERNAL_SERVER_ERROR, "UPLOAD_FAILED");
  }
}
