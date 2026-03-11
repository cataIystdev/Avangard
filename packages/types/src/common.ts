/**
 * Модуль общих типов
 *
 * Содержит универсальные типы для стандартизации ответов API,
 * обработки ошибок и HTTP-кодов статуса.
 *
 * @module common
 */

/**
 * Обёртка успешного ответа API.
 *
 * Стандартизирует формат ответов для всех эндпоинтов.
 *
 * @template T - Тип данных в ответе
 */
export interface ApiResponse<T> {
  /** Признак успешности запроса */
  success: true;

  /** Данные ответа */
  data: T;
}

/**
 * Стандартная структура ответа с ошибкой API.
 *
 * Используется для единообразной передачи ошибок клиенту.
 */
export interface ApiError {
  /** Признак неуспешности запроса */
  success: false;

  /** Сообщение об ошибке (человекочитаемое) */
  message: string;

  /** Код ошибки (машиночитаемый, для программной обработки) */
  code: string;
}

/**
 * Перечисление HTTP-кодов статуса, используемых в API.
 *
 * Содержит только коды, реально используемые в проекте,
 * для типобезопасности и читаемости кода.
 */
export enum HttpStatus {
  /** Успешный запрос */
  OK = 200,

  /** Ресурс успешно создан */
  CREATED = 201,

  /** Некорректный запрос (ошибка валидации) */
  BAD_REQUEST = 400,

  /** Не авторизован (невалидные учётные данные) */
  UNAUTHORIZED = 401,

  /** Доступ запрещён (недостаточно прав) */
  FORBIDDEN = 403,

  /** Ресурс не найден */
  NOT_FOUND = 404,

  /** Конфликт (дублирование данных) */
  CONFLICT = 409,

  /** Внутренняя ошибка сервера */
  INTERNAL_SERVER_ERROR = 500,
}

/**
 * Перечисление кодов ошибок аутентификации.
 *
 * Машиночитаемые коды для программной обработки ошибок на клиенте.
 */
export enum AuthErrorCode {
  /** Пользователь с таким email уже существует */
  EMAIL_ALREADY_EXISTS = "EMAIL_ALREADY_EXISTS",

  /** Пользователь с таким username уже существует */
  USERNAME_ALREADY_EXISTS = "USERNAME_ALREADY_EXISTS",

  /** Неверные учётные данные (email или пароль) */
  INVALID_CREDENTIALS = "INVALID_CREDENTIALS",

  /** Невалидный refresh-токен */
  INVALID_REFRESH_TOKEN = "INVALID_REFRESH_TOKEN",

  /** Refresh-токен истёк или был отозван */
  REFRESH_TOKEN_EXPIRED = "REFRESH_TOKEN_EXPIRED",

  /** Пользователь не найден */
  USER_NOT_FOUND = "USER_NOT_FOUND",

  /** Ошибка валидации входных данных */
  VALIDATION_ERROR = "VALIDATION_ERROR",

  /** Внутренняя ошибка сервера */
  INTERNAL_ERROR = "INTERNAL_ERROR",
}

/**
 * Перечисление кодов ошибок Core Service.
 *
 * Машиночитаемые коды для ошибок, связанных с серверами, каналами и доступом.
 */
export enum CoreErrorCode {
  /** Сервер не найден */
  SERVER_NOT_FOUND = "SERVER_NOT_FOUND",

  /** Канал не найден */
  CHANNEL_NOT_FOUND = "CHANNEL_NOT_FOUND",

  /** Категория не найдена */
  CATEGORY_NOT_FOUND = "CATEGORY_NOT_FOUND",

  /** Недостаточно прав для выполнения операции */
  FORBIDDEN = "FORBIDDEN",

  /** Пользователь не является участником сервера */
  NOT_A_MEMBER = "NOT_A_MEMBER",

  /** Отсутствует заголовок авторизации */
  MISSING_AUTH = "MISSING_AUTH",

  /** Invite не найден */
  INVITE_NOT_FOUND = "INVITE_NOT_FOUND",

  /** Invite истёк или исчерпал лимит использований */
  INVITE_EXPIRED = "INVITE_EXPIRED",

  /** Пользователь уже является участником сервера */
  ALREADY_A_MEMBER = "ALREADY_A_MEMBER",

  /** Роль не найдена */
  ROLE_NOT_FOUND = "ROLE_NOT_FOUND",

  /** Недостаточно прав (RBAC) */
  INSUFFICIENT_PERMISSIONS = "INSUFFICIENT_PERMISSIONS",

  /** Нельзя изменять роль с более высокой позицией */
  CANNOT_MODIFY_HIGHER_ROLE = "CANNOT_MODIFY_HIGHER_ROLE",

  /** Нельзя удалить роль @everyone */
  CANNOT_DELETE_EVERYONE_ROLE = "CANNOT_DELETE_EVERYONE_ROLE",
}

/**
 * Перечисление кодов ошибок Messages Service.
 *
 * Машиночитаемые коды для ошибок, связанных с сообщениями.
 */
export enum MessagesErrorCode {
  /** Доступ к каналу запрещённ */
  CHANNEL_ACCESS_DENIED = "CHANNEL_ACCESS_DENIED",

  /** Ошибка сохранения сообщения */
  MESSAGE_SAVE_FAILED = "MESSAGE_SAVE_FAILED",

  /** Ошибка загрузки истории сообщений */
  MESSAGE_LOAD_FAILED = "MESSAGE_LOAD_FAILED",

  /** Отсутствует заголовок авторизации */
  MISSING_AUTH = "MISSING_AUTH",

  /** Внутренняя ошибка сервиса */
  INTERNAL_ERROR = "INTERNAL_ERROR",

  /** Недостаточно прав для выполнения действия */
  PERMISSION_DENIED = "PERMISSION_DENIED",
}
