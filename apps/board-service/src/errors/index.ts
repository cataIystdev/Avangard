/**
 * Кастомные ошибки Board Service
 *
 * Иерархия ошибок для типизированной обработки
 * в маршрутах и бизнес-логике Kanban-досок.
 *
 * @module errors
 */

/**
 * Базовая ошибка Board Service.
 * Все кастомные ошибки наследуют от неё.
 */
export class BoardError extends Error {
  /** HTTP-код ответа */
  statusCode: number;
  /** Машиночитаемый код ошибки */
  code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = "BoardError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Ошибка доступа (403).
 * Пользователь не является участником сервера.
 */
export class ForbiddenError extends BoardError {
  constructor(message: string = "Доступ запрещён") {
    super(message, 403, "FORBIDDEN");
    this.name = "ForbiddenError";
  }
}

/**
 * Ресурс не найден (404).
 * Доска, колонка или карточка не существует.
 */
export class NotFoundError extends BoardError {
  constructor(message: string = "Ресурс не найден") {
    super(message, 404, "NOT_FOUND");
    this.name = "NotFoundError";
  }
}

/**
 * Ошибка валидации (400).
 * Некорректные данные в запросе.
 */
export class ValidationError extends BoardError {
  constructor(message: string = "Ошибка валидации") {
    super(message, 400, "VALIDATION_ERROR");
    this.name = "ValidationError";
  }
}
