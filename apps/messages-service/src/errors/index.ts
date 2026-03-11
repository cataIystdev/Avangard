/**
 * Кастомные ошибки Messages Service
 *
 * Иерархия ошибок для Messages Service. Базовый класс MessageServiceError
 * содержит HTTP-статус и машиночитаемый код ошибки.
 *
 * @module errors
 */

import { MessagesErrorCode } from "@avangard/types";

/**
 * Базовый класс ошибок Messages Service.
 *
 * Все кастомные ошибки наследуют от этого класса.
 * Содержит дополнительные поля для формирования HTTP-ответа.
 */
export class MessageServiceError extends Error {
  /** HTTP-код ответа */
  readonly statusCode: number;

  /** Машиночитаемый код ошибки */
  readonly code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = "MessageServiceError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Ошибка отсутствия заголовка авторизации (X-User-Id).
 *
 * Возвращается, когда запрос не содержит заголовка X-User-Id,
 * установленного API Gateway после валидации JWT.
 */
export class MissingAuthError extends MessageServiceError {
  constructor() {
    super(
      "Заголовок авторизации X-User-Id отсутствует",
      401,
      MessagesErrorCode.MISSING_AUTH
    );
    this.name = "MissingAuthError";
  }
}

/**
 * Ошибка доступа к каналу.
 *
 * Возвращается, когда пользователь пытается взаимодействовать
 * с каналом сервера, участником которого он не является.
 */
export class ChannelAccessDeniedError extends MessageServiceError {
  constructor() {
    super(
      "Доступ к каналу запрещён",
      403,
      MessagesErrorCode.CHANNEL_ACCESS_DENIED
    );
    this.name = "ChannelAccessDeniedError";
  }
}

/**
 * Ошибка сохранения сообщения в ScyllaDB.
 */
export class MessageSaveError extends MessageServiceError {
  constructor(detail?: string) {
    super(
      detail ?? "Ошибка сохранения сообщения",
      500,
      MessagesErrorCode.MESSAGE_SAVE_FAILED
    );
    this.name = "MessageSaveError";
  }
}

/**
 * Ошибка загрузки истории сообщений из ScyllaDB.
 */
export class MessageLoadError extends MessageServiceError {
  constructor(detail?: string) {
    super(
      detail ?? "Ошибка загрузки истории сообщений",
      500,
      MessagesErrorCode.MESSAGE_LOAD_FAILED
    );
    this.name = "MessageLoadError";
  }
}

/**
 * Ошибка недостаточных прав доступа.
 *
 * Возвращается когда у пользователя нет необходимого
 * разрешения (permission) для выполнения действия в канале.
 */
export class PermissionDeniedError extends MessageServiceError {
  constructor(detail?: string) {
    super(
      detail ?? "Недостаточно прав для выполнения действия",
      403,
      MessagesErrorCode.PERMISSION_DENIED
    );
    this.name = "PermissionDeniedError";
  }
}
