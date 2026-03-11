/**
 * Модуль кастомных ошибок аутентификации
 *
 * Определяет иерархию классов ошибок для auth-service.
 * Каждый класс содержит HTTP-код статуса и машиночитаемый код ошибки,
 * что позволяет единообразно обрабатывать ошибки в маршрутах Elysia.
 *
 * @module errors
 */

import { HttpStatus, AuthErrorCode } from "@avangard/types";

/**
 * Базовый класс ошибки аутентификации.
 *
 * Расширяет стандартный `Error`, добавляя HTTP-код статуса
 * и машиночитаемый код ошибки для программной обработки.
 */
export class AuthError extends Error {
  /** HTTP-код статуса ответа */
  public readonly statusCode: number;

  /** Машиночитаемый код ошибки */
  public readonly code: string;

  /**
   * @param message - Человекочитаемое описание ошибки
   * @param statusCode - HTTP-код статуса (по умолчанию 401)
   * @param code - Код ошибки из перечисления AuthErrorCode
   */
  constructor(
    message: string,
    statusCode: number = HttpStatus.UNAUTHORIZED,
    code: string = AuthErrorCode.INVALID_CREDENTIALS
  ) {
    super(message);
    this.name = "AuthError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Ошибка конфликта данных (дублирование).
 *
 * Используется при попытке создать пользователя с уже занятым
 * email или username. HTTP 409 Conflict.
 */
export class ConflictError extends AuthError {
  /**
   * @param message - Описание конфликта
   * @param code - Код ошибки (EMAIL_ALREADY_EXISTS или USERNAME_ALREADY_EXISTS)
   */
  constructor(
    message: string,
    code: string = AuthErrorCode.EMAIL_ALREADY_EXISTS
  ) {
    super(message, HttpStatus.CONFLICT, code);
    this.name = "ConflictError";
  }
}

/**
 * Ошибка «ресурс не найден».
 *
 * Используется когда запрашиваемый пользователь не найден в БД.
 * HTTP 404 Not Found.
 */
export class NotFoundError extends AuthError {
  /**
   * @param message - Описание отсутствующего ресурса
   */
  constructor(message: string = "Пользователь не найден") {
    super(message, HttpStatus.NOT_FOUND, AuthErrorCode.USER_NOT_FOUND);
    this.name = "NotFoundError";
  }
}

/**
 * Ошибка валидации входных данных.
 *
 * Используется при некорректном формате входных данных.
 * HTTP 400 Bad Request.
 */
export class ValidationError extends AuthError {
  /**
   * @param message - Описание ошибки валидации
   */
  constructor(message: string = "Ошибка валидации данных") {
    super(message, HttpStatus.BAD_REQUEST, AuthErrorCode.VALIDATION_ERROR);
    this.name = "ValidationError";
  }
}
