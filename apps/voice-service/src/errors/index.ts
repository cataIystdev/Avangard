/**
 * Кастомные ошибки Voice Service
 *
 * Иерархия ошибок для обработки различных сценариев:
 * - VoiceError (базовый класс)
 * - ForbiddenError (нет доступа)
 * - ChannelNotFoundError (канал не найден)
 * - InvalidChannelTypeError (канал не является голосовым)
 *
 * @module errors
 */

import { HttpStatus } from "@avangard/types";

/**
 * Базовая ошибка Voice Service.
 *
 * Все специализированные ошибки наследуются от этого класса.
 * Содержит HTTP-код статуса и внутренний код ошибки.
 */
export class VoiceError extends Error {
  /** HTTP-код статуса ответа */
  readonly statusCode: number;

  /** Внутренний код ошибки для идентификации на клиенте */
  readonly code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = "VoiceError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Ошибка отсутствия доступа.
 *
 * Возвращается, когда пользователь не является участником
 * сервера, к которому привязан голосовой канал.
 */
export class ForbiddenError extends VoiceError {
  constructor(message = "Нет доступа к голосовому каналу") {
    super(message, HttpStatus.FORBIDDEN, "FORBIDDEN");
    this.name = "ForbiddenError";
  }
}

/**
 * Ошибка несуществующего канала.
 *
 * Возвращается, когда канал с указанным ID не найден в базе данных.
 */
export class ChannelNotFoundError extends VoiceError {
  constructor(message = "Канал не найден") {
    super(message, HttpStatus.NOT_FOUND, "CHANNEL_NOT_FOUND");
    this.name = "ChannelNotFoundError";
  }
}

/**
 * Ошибка неверного типа канала.
 *
 * Возвращается при попытке подключиться к текстовому каналу
 * через голосовой эндпоинт.
 */
export class InvalidChannelTypeError extends VoiceError {
  constructor(message = "Канал не является голосовым") {
    super(message, HttpStatus.BAD_REQUEST, "INVALID_CHANNEL_TYPE");
    this.name = "InvalidChannelTypeError";
  }
}
