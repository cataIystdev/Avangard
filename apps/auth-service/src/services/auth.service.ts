/**
 * Сервис аутентификации — бизнес-логика
 *
 * Содержит ядро аутентификационной логики: регистрация, вход,
 * обновление токенов. Работает с базой данных через Drizzle ORM,
 * с Redis через модуль redis, с паролями через Bun.password.
 *
 * Сервис отвечает за:
 * - Проверку уникальности email и username при регистрации
 * - Хэширование и верификацию паролей
 * - Генерацию и ротацию пар токенов (access + refresh)
 * - Управление refresh-токенами в Redis
 *
 * @module services/auth
 */

import { db, users, eq, or } from "@avangard/db";
import type { AuthResponse, JwtPayload, IUserPublic } from "@avangard/types";
import { generateAccessToken, generateRefreshToken } from "../lib/jwt";
import { hashPassword, verifyPassword } from "../lib/password";
import {
  setRefreshToken,
  getRefreshToken,
  deleteRefreshToken,
} from "../lib/redis";
import { AuthError, ConflictError } from "../errors";
import { HttpStatus, AuthErrorCode } from "@avangard/types";

/**
 * Параметры для регистрации нового пользователя.
 */
interface RegisterParams {
  /** Имя пользователя (3–32 символа) */
  username: string;
  /** Электронная почта */
  email: string;
  /** Пароль (минимум 8 символов) */
  password: string;
}

/**
 * Параметры для входа в систему.
 */
interface LoginParams {
  /** Электронная почта */
  email: string;
  /** Пароль */
  password: string;
}

/**
 * Преобразует полную запись пользователя из БД в публичный формат.
 *
 * Удаляет чувствительные данные (хэш пароля) перед отправкой клиенту.
 *
 * @param user - Полная запись пользователя из БД
 * @returns Публичные данные пользователя
 */
function toPublicUser(user: typeof users.$inferSelect): IUserPublic {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    avatarUrl: user.avatarUrl,
    profileThemeSvg: user.profileThemeSvg,
    createdAt: user.createdAt,
  };
}

/**
 * Генерирует пару токенов (access + refresh) для пользователя
 * и сохраняет refresh-токен в Redis.
 *
 * @param payload - Полезная нагрузка для access-токена
 * @returns Пара токенов и публичные данные пользователя
 */
async function generateTokenPair(
  payload: JwtPayload
): Promise<{ accessToken: string; refreshToken: string }> {
  /** Генерация access-токена (JWT) и refresh-токена (hex-строка) */
  const accessToken = await generateAccessToken(payload);
  const refreshToken = generateRefreshToken();

  /** Сохранение refresh-токена в Redis с привязкой к userId */
  await setRefreshToken(payload.userId, refreshToken);

  return { accessToken, refreshToken };
}

/**
 * Регистрация нового пользователя.
 *
 * Алгоритм:
 * 1. Проверка уникальности email и username в БД.
 * 2. Хэширование пароля алгоритмом argon2id.
 * 3. Вставка записи в таблицу `users`.
 * 4. Генерация пары токенов (access + refresh).
 * 5. Сохранение refresh-токена в Redis.
 *
 * @param params - Данные для регистрации (username, email, password)
 * @returns Публичные данные пользователя и пара токенов
 * @throws ConflictError — если email или username уже заняты
 * @throws AuthError — при внутренней ошибке
 */
export async function register(params: RegisterParams): Promise<AuthResponse> {
  const { username, email, password } = params;

  /** Шаг 1: Проверка уникальности email и username */
  const existingUser = await db
    .select({ id: users.id, email: users.email, username: users.username })
    .from(users)
    .where(or(eq(users.email, email), eq(users.username, username)))
    .limit(1);

  if (existingUser.length > 0) {
    const existing = existingUser[0];

    if (existing.email === email) {
      throw new ConflictError(
        "Пользователь с таким email уже существует",
        AuthErrorCode.EMAIL_ALREADY_EXISTS
      );
    }

    throw new ConflictError(
      "Пользователь с таким именем уже существует",
      AuthErrorCode.USERNAME_ALREADY_EXISTS
    );
  }

  /** Шаг 2: Хэширование пароля */
  const passwordHash = await hashPassword(password);

  /** Шаг 3: Вставка записи в БД */
  const [newUser] = await db
    .insert(users)
    .values({
      username,
      email,
      passwordHash,
    })
    .returning();

  /** Шаг 4: Генерация пары токенов */
  const jwtPayload: JwtPayload = {
    userId: newUser.id,
    username: newUser.username,
    email: newUser.email,
  };

  const { accessToken, refreshToken } = await generateTokenPair(jwtPayload);

  /** Шаг 5: Формирование ответа */
  return {
    user: toPublicUser(newUser),
    accessToken,
    refreshToken,
  };
}

/**
 * Вход в систему (аутентификация).
 *
 * Алгоритм:
 * 1. Поиск пользователя по email в БД.
 * 2. Верификация пароля через Bun.password.verify.
 * 3. Генерация пары токенов (access + refresh).
 * 4. Сохранение refresh-токена в Redis.
 *
 * @param params - Данные для входа (email, password)
 * @returns Публичные данные пользователя и пара токенов
 * @throws AuthError — если email не найден или пароль неверный
 */
export async function login(params: LoginParams): Promise<AuthResponse> {
  const { email, password } = params;

  /** Шаг 1: Поиск пользователя по email */
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user) {
    throw new AuthError(
      "Неверный email или пароль",
      HttpStatus.UNAUTHORIZED,
      AuthErrorCode.INVALID_CREDENTIALS
    );
  }

  /** Шаг 2: Верификация пароля */
  const isPasswordValid = await verifyPassword(password, user.passwordHash);

  if (!isPasswordValid) {
    throw new AuthError(
      "Неверный email или пароль",
      HttpStatus.UNAUTHORIZED,
      AuthErrorCode.INVALID_CREDENTIALS
    );
  }

  /** Шаг 3: Генерация пары токенов */
  const jwtPayload: JwtPayload = {
    userId: user.id,
    username: user.username,
    email: user.email,
  };

  const { accessToken, refreshToken } = await generateTokenPair(jwtPayload);

  /** Шаг 4: Формирование ответа */
  return {
    user: toPublicUser(user),
    accessToken,
    refreshToken,
  };
}

/**
 * Обновление пары токенов (ротация refresh-токена).
 *
 * Алгоритм:
 * 1. Проверка наличия refresh-токена в Redis.
 * 2. Получение userId из Redis.
 * 3. Загрузка данных пользователя из БД.
 * 4. Удаление старого refresh-токена из Redis.
 * 5. Генерация новой пары токенов.
 * 6. Сохранение нового refresh-токена в Redis.
 *
 * Ротация: старый refresh-токен удаляется, создаётся новый.
 * Это защищает от повторного использования скомпрометированного токена.
 *
 * @param oldRefreshToken - Текущий refresh-токен для обновления
 * @returns Публичные данные пользователя и новая пара токенов
 * @throws AuthError — если refresh-токен невалиден или пользователь не найден
 */
export async function refresh(oldRefreshToken: string): Promise<AuthResponse> {
  /** Шаг 1: Проверка refresh-токена в Redis */
  const userId = await getRefreshToken(oldRefreshToken);

  if (!userId) {
    throw new AuthError(
      "Невалидный или истёкший refresh-токен",
      HttpStatus.UNAUTHORIZED,
      AuthErrorCode.INVALID_REFRESH_TOKEN
    );
  }

  /** Шаг 2: Загрузка данных пользователя из БД */
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    /** Удаление осиротевшего токена из Redis */
    await deleteRefreshToken(oldRefreshToken);

    throw new AuthError(
      "Пользователь не найден",
      HttpStatus.UNAUTHORIZED,
      AuthErrorCode.USER_NOT_FOUND
    );
  }

  /** Шаг 3: Удаление старого refresh-токена (ротация) */
  await deleteRefreshToken(oldRefreshToken);

  /** Шаг 4: Генерация новой пары токенов */
  const jwtPayload: JwtPayload = {
    userId: user.id,
    username: user.username,
    email: user.email,
  };

  const { accessToken, refreshToken } = await generateTokenPair(jwtPayload);

  /** Шаг 5: Формирование ответа */
  return {
    user: toPublicUser(user),
    accessToken,
    refreshToken,
  };
}
