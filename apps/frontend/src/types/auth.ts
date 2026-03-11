/**
 * Типы ответов API аутентификации
 *
 * Описывает структуру ответов от эндпоинтов /auth/*,
 * включая данные пользователя и пару JWT-токенов.
 *
 * @module types/auth
 */

import type { User } from "./user";

/** Данные ответа на успешную аутентификацию */
export interface AuthData {
  /** Публичные данные пользователя */
  user: User;
  /** JWT access-токен (срок жизни: 15 минут) */
  accessToken: string;
  /** Refresh-токен (срок жизни: 7 дней) */
  refreshToken: string;
}

/** Обертка API-ответа */
export interface ApiResponse<T> {
  /** Флаг успешности операции */
  success: boolean;
  /** Данные ответа (при успехе) */
  data?: T;
  /** Сообщение об ошибке (при неудаче) */
  message?: string;
  /** Код ошибки (при неудаче) */
  code?: string;
}

/** Тело запроса на регистрацию */
export interface RegisterBody {
  /** Имя пользователя (от 3 до 32 символов) */
  username: string;
  /** Электронная почта */
  email: string;
  /** Пароль (минимум 8 символов) */
  password: string;
}

/** Тело запроса на вход */
export interface LoginBody {
  /** Электронная почта */
  email: string;
  /** Пароль */
  password: string;
}
