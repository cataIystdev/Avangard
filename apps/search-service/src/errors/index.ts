/**
 * Иерархия ошибок Search Service
 *
 * @module errors
 */

import { HttpStatus } from "@avangard/types";

/**
 * Базовый класс для всех ошибок Search Service.
 */
export class SearchError extends Error {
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
 * Ошибка недоступности Elasticsearch.
 */
export class ElasticUnavailableError extends SearchError {
  constructor(message: string = "Сервис поиска временно недоступен") {
    super(message, HttpStatus.SERVICE_UNAVAILABLE ?? 503, "SEARCH_UNAVAILABLE");
  }
}

/**
 * Ошибка доступа к каналу или отсутствия прав.
 */
export class ForbiddenError extends SearchError {
  constructor(message: string = "Нет доступа к каналу") {
    super(message, HttpStatus.FORBIDDEN, "FORBIDDEN");
  }
}
