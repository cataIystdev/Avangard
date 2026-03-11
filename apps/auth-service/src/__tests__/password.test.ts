/**
 * Unit-тесты для модуля работы с паролями
 *
 * Проверяет корректность хэширования и верификации паролей
 * через Bun.password API с алгоритмом argon2id.
 *
 * @module __tests__/password
 */

import { describe, expect, it } from "bun:test";
import { hashPassword, verifyPassword } from "../lib/password";

describe("Модуль паролей", () => {
  /** Тестовый пароль */
  const testPassword = "TestSecure123!";

  describe("hashPassword", () => {
    it("должна возвращать хэш отличный от исходного пароля", async () => {
      const hash = await hashPassword(testPassword);
      expect(hash).not.toBe(testPassword);
    });

    it("должна создавать хэш в формате argon2id", async () => {
      const hash = await hashPassword(testPassword);
      expect(hash).toStartWith("$argon2id$");
    });

    it("должна создавать разные хэши для одинаковых паролей (соль)", async () => {
      const hash1 = await hashPassword(testPassword);
      const hash2 = await hashPassword(testPassword);
      expect(hash1).not.toBe(hash2);
    });

    it("должна создавать непустой хэш", async () => {
      const hash = await hashPassword(testPassword);
      expect(hash.length).toBeGreaterThan(0);
    });
  });

  describe("verifyPassword", () => {
    it("должна подтверждать верный пароль", async () => {
      const hash = await hashPassword(testPassword);
      const isValid = await verifyPassword(testPassword, hash);
      expect(isValid).toBe(true);
    });

    it("должна отклонять неверный пароль", async () => {
      const hash = await hashPassword(testPassword);
      const isValid = await verifyPassword("WrongPassword123!", hash);
      expect(isValid).toBe(false);
    });

    it("должна отклонять пустой пароль", async () => {
      const hash = await hashPassword(testPassword);
      const isValid = await verifyPassword("", hash);
      expect(isValid).toBe(false);
    });
  });
});
