/**
 * Маршруты аутентификации (Elysia)
 *
 * Определяет REST API эндпоинты для регистрации, входа и обновления токенов.
 * Все эндпоинты используют валидацию входных данных через `t.Object`.
 *
 * Маршруты:
 * - `POST /auth/register` — регистрация нового пользователя
 * - `POST /auth/login` — вход в систему
 * - `POST /auth/refresh` — обновление пары токенов
 *
 * @module routes/auth
 */

import { Elysia, t } from "elysia";
import { register, login, refresh } from "../services/auth.service";
import { AuthError } from "../errors";
import { HttpStatus } from "@avangard/types";

/**
 * Схема валидации тела запроса на регистрацию.
 *
 * - username: 3–32 символа
 * - email: валидный формат email
 * - password: минимум 8 символов
 */
const registerBodySchema = t.Object({
  username: t.String({
    minLength: 3,
    maxLength: 32,
    description: "Имя пользователя (от 3 до 32 символов)",
  }),
  email: t.String({
    format: "email",
    description: "Электронная почта",
  }),
  password: t.String({
    minLength: 8,
    description: "Пароль (минимум 8 символов)",
  }),
});

/**
 * Схема валидации тела запроса на вход.
 *
 * - email: валидный формат email
 * - password: непустая строка
 */
const loginBodySchema = t.Object({
  email: t.String({
    format: "email",
    description: "Электронная почта",
  }),
  password: t.String({
    minLength: 1,
    description: "Пароль",
  }),
});

/**
 * Схема валидации тела запроса на обновление токенов.
 *
 * - refreshToken: непустая строка
 */
const refreshBodySchema = t.Object({
  refreshToken: t.String({
    minLength: 1,
    description: "Refresh-токен",
  }),
});

/**
 * Создаёт экземпляр Elysia с маршрутами аутентификации.
 *
 * Включает обработку ошибок: если ошибка является `AuthError`,
 * возвращает соответствующий HTTP-код и структурированный ответ.
 * Для прочих ошибок — HTTP 500 с общим сообщением.
 *
 * @returns Экземпляр Elysia с подключёнными маршрутами аутентификации
 */
export const authRoutes = new Elysia({ prefix: "/auth" })
  /**
   * Глобальный обработчик ошибок для маршрутов аутентификации.
   *
   * Перехватывает все ошибки, возникающие в обработчиках маршрутов,
   * и формирует единообразный ответ с ошибкой.
   */
  .onError(({ error, set }) => {
    if (error instanceof AuthError) {
      set.status = error.statusCode;
      return {
        success: false,
        message: error.message,
        code: error.code,
      };
    }

    /** Обработка ошибок валидации Elysia */
    if (error.message?.includes("Validation")) {
      set.status = HttpStatus.BAD_REQUEST;
      return {
        success: false,
        message: "Ошибка валидации входных данных",
        code: "VALIDATION_ERROR",
      };
    }

    /** Необработанная ошибка — логирование и ответ 500 */
    console.error("❌ Необработанная ошибка:", error);
    set.status = HttpStatus.INTERNAL_SERVER_ERROR;
    return {
      success: false,
      message: "Внутренняя ошибка сервера",
      code: "INTERNAL_ERROR",
    };
  })

  /**
   * POST /auth/register — Регистрация нового пользователя.
   *
   * Принимает username, email и password. Проверяет уникальность,
   * хэширует пароль, создаёт запись в БД и возвращает пару токенов.
   *
   * @returns 201 Created — данные пользователя, access и refresh токены
   * @throws 409 Conflict — если email или username уже заняты
   * @throws 400 Bad Request — при ошибке валидации
   */
  .post(
    "/register",
    async ({ body, set }) => {
      const result = await register(body);
      set.status = HttpStatus.CREATED;
      return {
        success: true,
        data: result,
      };
    },
    {
      body: registerBodySchema,
      detail: {
        summary: "Регистрация нового пользователя",
        tags: ["Аутентификация"],
      },
    }
  )

  /**
   * POST /auth/login — Вход в систему.
   *
   * Принимает email и password. Проверяет учётные данные
   * и возвращает пару токенов при успехе.
   *
   * @returns 200 OK — данные пользователя, access и refresh токены
   * @throws 401 Unauthorized — при неверных учётных данных
   */
  .post(
    "/login",
    async ({ body }) => {
      const result = await login(body);
      return {
        success: true,
        data: result,
      };
    },
    {
      body: loginBodySchema,
      detail: {
        summary: "Вход в систему",
        tags: ["Аутентификация"],
      },
    }
  )

  /**
   * POST /auth/refresh — Обновление пары токенов.
   *
   * Принимает refresh-токен, верифицирует его в Redis,
   * выполняет ротацию (удаление старого, создание нового)
   * и возвращает новую пару токенов.
   *
   * @returns 200 OK — данные пользователя, новые access и refresh токены
   * @throws 401 Unauthorized — при невалидном или истёкшем refresh-токене
   */
  .post(
    "/refresh",
    async ({ body }) => {
      const result = await refresh(body.refreshToken);
      return {
        success: true,
        data: result,
      };
    },
    {
      body: refreshBodySchema,
      detail: {
        summary: "Обновление пары токенов",
        tags: ["Аутентификация"],
      },
    }
  );
