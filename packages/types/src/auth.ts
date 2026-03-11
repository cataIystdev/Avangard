/**
 * Модуль типов аутентификации
 *
 * Содержит DTO (Data Transfer Objects) для запросов и ответов
 * аутентификационных эндпоинтов: регистрация, логин, обновление токенов.
 * Также включает типы для JWT-полезной нагрузки и пары токенов.
 *
 * @module auth
 */

import type { IUserPublic } from "./user";

/**
 * Тело запроса на регистрацию нового пользователя.
 *
 * Передаётся в `POST /auth/register`.
 */
export interface RegisterBody {
  /** Имя пользователя (от 3 до 32 символов) */
  username: string;

  /** Электронная почта */
  email: string;

  /** Пароль (минимум 8 символов) */
  password: string;
}

/**
 * Тело запроса на вход в систему.
 *
 * Передаётся в `POST /auth/login`.
 */
export interface LoginBody {
  /** Электронная почта */
  email: string;

  /** Пароль */
  password: string;
}

/**
 * Тело запроса на обновление токенов.
 *
 * Передаётся в `POST /auth/refresh`.
 */
export interface RefreshBody {
  /** Refresh-токен, полученный при регистрации или логине */
  refreshToken: string;
}

/**
 * Пара токенов доступа.
 *
 * Содержит access-токен (короткий срок жизни) и refresh-токен
 * (длинный срок жизни, для ротации).
 */
export interface TokenPair {
  /** JWT access-токен (срок жизни: 15 минут) */
  accessToken: string;

  /** Refresh-токен (срок жизни: 7 дней, хранится в Redis) */
  refreshToken: string;
}

/**
 * Полезная нагрузка JWT access-токена.
 *
 * Содержит минимальный набор данных для идентификации пользователя
 * без обращения к базе данных.
 */
export interface JwtPayload {
  /** Уникальный идентификатор пользователя (UUID v4) */
  userId: string;

  /** Имя пользователя */
  username: string;

  /** Электронная почта пользователя */
  email: string;
}

/**
 * Ответ на успешную аутентификацию (регистрация, логин, обновление токенов).
 *
 * Включает публичные данные пользователя и пару токенов.
 */
export interface AuthResponse {
  /** Публичные данные пользователя */
  user: IUserPublic;

  /** JWT access-токен */
  accessToken: string;

  /** Refresh-токен */
  refreshToken: string;
}
