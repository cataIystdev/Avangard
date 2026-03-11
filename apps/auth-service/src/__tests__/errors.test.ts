/**
 * Unit-тесты для кастомных ошибок аутентификации
 *
 * Проверяет корректность создания и свойств ошибок:
 * AuthError, ConflictError, NotFoundError, ValidationError.
 *
 * @module __tests__/errors
 */

import { describe, expect, it } from "bun:test";
import { AuthError, ConflictError, NotFoundError, ValidationError } from "../errors";
import { HttpStatus, AuthErrorCode } from "@avangard/types";

describe("Кастомные ошибки аутентификации", () => {
  describe("AuthError", () => {
    it("должна иметь корректные свойства по умолчанию", () => {
      const error = new AuthError("Тестовая ошибка");
      expect(error.message).toBe("Тестовая ошибка");
      expect(error.statusCode).toBe(HttpStatus.UNAUTHORIZED);
      expect(error.code).toBe(AuthErrorCode.INVALID_CREDENTIALS);
      expect(error.name).toBe("AuthError");
      expect(error instanceof Error).toBe(true);
    });

    it("должна принимать кастомные statusCode и code", () => {
      const error = new AuthError("Ошибка", 403, "CUSTOM_CODE");
      expect(error.statusCode).toBe(403);
      expect(error.code).toBe("CUSTOM_CODE");
    });
  });

  describe("ConflictError", () => {
    it("должна иметь статус 409", () => {
      const error = new ConflictError("Email занят");
      expect(error.statusCode).toBe(HttpStatus.CONFLICT);
      expect(error.name).toBe("ConflictError");
      expect(error instanceof AuthError).toBe(true);
    });

    it("должна принимать кастомный код ошибки", () => {
      const error = new ConflictError(
        "Username занят",
        AuthErrorCode.USERNAME_ALREADY_EXISTS
      );
      expect(error.code).toBe(AuthErrorCode.USERNAME_ALREADY_EXISTS);
    });
  });

  describe("NotFoundError", () => {
    it("должна иметь статус 404 и сообщение по умолчанию", () => {
      const error = new NotFoundError();
      expect(error.statusCode).toBe(HttpStatus.NOT_FOUND);
      expect(error.message).toBe("Пользователь не найден");
      expect(error.code).toBe(AuthErrorCode.USER_NOT_FOUND);
      expect(error.name).toBe("NotFoundError");
    });
  });

  describe("ValidationError", () => {
    it("должна иметь статус 400 и сообщение по умолчанию", () => {
      const error = new ValidationError();
      expect(error.statusCode).toBe(HttpStatus.BAD_REQUEST);
      expect(error.message).toBe("Ошибка валидации данных");
      expect(error.code).toBe(AuthErrorCode.VALIDATION_ERROR);
      expect(error.name).toBe("ValidationError");
    });

    it("должна принимать кастомное сообщение", () => {
      const error = new ValidationError("Некорректный email");
      expect(error.message).toBe("Некорректный email");
    });
  });
});
