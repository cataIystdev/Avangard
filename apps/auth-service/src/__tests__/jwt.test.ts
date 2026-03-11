/**
 * Unit-тесты для модуля JWT
 *
 * Проверяет корректность генерации и верификации access-токенов,
 * а также генерации refresh-токенов.
 *
 * @module __tests__/jwt
 */

import { describe, expect, it } from "bun:test";
import { generateAccessToken, generateRefreshToken, verifyAccessToken } from "../lib/jwt";
import type { JwtPayload } from "@avangard/types";

describe("Модуль JWT", () => {
  /** Тестовая полезная нагрузка */
  const testPayload: JwtPayload = {
    userId: "550e8400-e29b-41d4-a716-446655440000",
    username: "testuser",
    email: "test@test.com",
  };

  describe("generateAccessToken", () => {
    it("должна генерировать непустую строку", async () => {
      const token = await generateAccessToken(testPayload);
      expect(token).toBeTruthy();
      expect(typeof token).toBe("string");
    });

    it("должна генерировать валидный JWT формат (3 части через точку)", async () => {
      const token = await generateAccessToken(testPayload);
      const parts = token.split(".");
      expect(parts).toHaveLength(3);
    });

    it("должна генерировать валидные токены при каждом вызове", async () => {
      const token1 = await generateAccessToken(testPayload);
      const token2 = await generateAccessToken(testPayload);
      /** Оба токена должны быть валидными */
      const payload1 = await verifyAccessToken(token1);
      const payload2 = await verifyAccessToken(token2);
      expect(payload1).not.toBeNull();
      expect(payload2).not.toBeNull();
      expect(payload1!.userId).toBe(testPayload.userId);
      expect(payload2!.userId).toBe(testPayload.userId);
    });
  });

  describe("verifyAccessToken", () => {
    it("должна верифицировать валидный токен и вернуть данные пользователя", async () => {
      const token = await generateAccessToken(testPayload);
      const payload = await verifyAccessToken(token);

      expect(payload).not.toBeNull();
      expect(payload!.userId).toBe(testPayload.userId);
      expect(payload!.username).toBe(testPayload.username);
      expect(payload!.email).toBe(testPayload.email);
    });

    it("должна возвращать null для невалидного токена", async () => {
      const payload = await verifyAccessToken("invalid.token.here");
      expect(payload).toBeNull();
    });

    it("должна возвращать null для пустой строки", async () => {
      const payload = await verifyAccessToken("");
      expect(payload).toBeNull();
    });

    it("должна возвращать null для модифицированного токена", async () => {
      const token = await generateAccessToken(testPayload);
      const tampered = token.slice(0, -5) + "xxxxx";
      const payload = await verifyAccessToken(tampered);
      expect(payload).toBeNull();
    });
  });

  describe("generateRefreshToken", () => {
    it("должна генерировать строку длиной 64 символа (32 байта в hex)", () => {
      const token = generateRefreshToken();
      expect(token).toHaveLength(64);
    });

    it("должна генерировать строку из hex-символов", () => {
      const token = generateRefreshToken();
      expect(token).toMatch(/^[0-9a-f]{64}$/);
    });

    it("должна генерировать уникальные токены", () => {
      const token1 = generateRefreshToken();
      const token2 = generateRefreshToken();
      expect(token1).not.toBe(token2);
    });
  });
});
