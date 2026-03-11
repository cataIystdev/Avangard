/**
 * Кастомные классы ошибок Core Service
 *
 * Определяет иерархию ошибок для обработки бизнес-логики
 * серверов, каналов и управления доступом.
 *
 * Все ошибки наследуются от базового класса `CoreError`,
 * который содержит HTTP-код статуса и машиночитаемый код ошибки.
 *
 * @module errors
 */

import { HttpStatus, CoreErrorCode } from "@avangard/types";

/**
 * Базовая ошибка Core Service.
 *
 * Содержит HTTP-код статуса и машиночитаемый код ошибки
 * для единообразной обработки в Elysia-маршрутах.
 */
export class CoreError extends Error {
  /** HTTP-код статуса для ответа клиенту */
  public readonly statusCode: number;

  /** Машиночитаемый код ошибки */
  public readonly code: string;

  constructor(
    message: string,
    statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR,
    code: string = "INTERNAL_ERROR"
  ) {
    super(message);
    this.name = "CoreError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Ошибка: сервер не найден (404).
 */
export class ServerNotFoundError extends CoreError {
  constructor(message: string = "Сервер не найден") {
    super(message, HttpStatus.NOT_FOUND, CoreErrorCode.SERVER_NOT_FOUND);
    this.name = "ServerNotFoundError";
  }
}

/**
 * Ошибка: канал не найден (404).
 */
export class ChannelNotFoundError extends CoreError {
  constructor(message: string = "Канал не найден") {
    super(message, HttpStatus.NOT_FOUND, CoreErrorCode.CHANNEL_NOT_FOUND);
    this.name = "ChannelNotFoundError";
  }
}

/**
 * Ошибка: категория не найдена (404).
 */
export class CategoryNotFoundError extends CoreError {
  constructor(message: string = "Категория не найдена") {
    super(message, HttpStatus.NOT_FOUND, CoreErrorCode.CATEGORY_NOT_FOUND);
    this.name = "CategoryNotFoundError";
  }
}

/**
 * Ошибка: недостаточно прав (403).
 */
export class ForbiddenError extends CoreError {
  constructor(message: string = "Недостаточно прав для выполнения операции") {
    super(message, HttpStatus.FORBIDDEN, CoreErrorCode.FORBIDDEN);
    this.name = "ForbiddenError";
  }
}

/**
 * Ошибка: пользователь не является участником сервера (403).
 */
export class NotAMemberError extends CoreError {
  constructor(message: string = "Вы не являетесь участником этого сервера") {
    super(message, HttpStatus.FORBIDDEN, CoreErrorCode.NOT_A_MEMBER);
    this.name = "NotAMemberError";
  }
}

/**
 * Ошибка: отсутствует авторизация (401).
 */
export class MissingAuthError extends CoreError {
  constructor(message: string = "Заголовок X-User-Id отсутствует") {
    super(message, HttpStatus.UNAUTHORIZED, CoreErrorCode.MISSING_AUTH);
    this.name = "MissingAuthError";
  }
}

/**
 * Ошибка: invite не найден (404).
 */
export class InviteNotFoundError extends CoreError {
  constructor(message: string = "Приглашение не найдено") {
    super(message, HttpStatus.NOT_FOUND, CoreErrorCode.INVITE_NOT_FOUND);
    this.name = "InviteNotFoundError";
  }
}

/**
 * Ошибка: invite истёк или исчерпан (410).
 */
export class InviteExpiredError extends CoreError {
  constructor(message: string = "Приглашение недействительно") {
    super(message, 410, CoreErrorCode.INVITE_EXPIRED);
    this.name = "InviteExpiredError";
  }
}

/**
 * Ошибка: пользователь уже участник сервера (409).
 */
export class AlreadyAMemberError extends CoreError {
  constructor(message: string = "Вы уже являетесь участником этого сервера") {
    super(message, HttpStatus.CONFLICT, CoreErrorCode.ALREADY_A_MEMBER);
    this.name = "AlreadyAMemberError";
  }
}

/**
 * Ошибка: роль не найдена (404).
 */
export class RoleNotFoundError extends CoreError {
  constructor(message: string = "Роль не найдена") {
    super(message, HttpStatus.NOT_FOUND, CoreErrorCode.ROLE_NOT_FOUND);
    this.name = "RoleNotFoundError";
  }
}

/**
 * Ошибка: недостаточно прав RBAC (403).
 */
export class InsufficientPermissionsError extends CoreError {
  constructor(message: string = "Недостаточно прав для выполнения операции") {
    super(message, HttpStatus.FORBIDDEN, CoreErrorCode.INSUFFICIENT_PERMISSIONS);
    this.name = "InsufficientPermissionsError";
  }
}

/**
 * Ошибка: попытка изменить роль с более высокой позицией (403).
 */
export class CannotModifyHigherRoleError extends CoreError {
  constructor(message: string = "Нельзя изменять роль с позицией выше или равной вашей") {
    super(message, HttpStatus.FORBIDDEN, CoreErrorCode.CANNOT_MODIFY_HIGHER_ROLE);
    this.name = "CannotModifyHigherRoleError";
  }
}

/**
 * Ошибка: попытка удалить роль @everyone (400).
 */
export class CannotDeleteEveryoneRoleError extends CoreError {
  constructor(message: string = "Нельзя удалить роль @everyone") {
    super(message, HttpStatus.BAD_REQUEST, CoreErrorCode.CANNOT_DELETE_EVERYONE_ROLE);
    this.name = "CannotDeleteEveryoneRoleError";
  }
}

