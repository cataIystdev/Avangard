/**
 * Unit-тесты для модуля конфигурации
 *
 * Проверяет корректность загрузки конфигурации и парсинга TTL.
 *
 * @module __tests__/config
 */

import { describe, expect, it } from "bun:test";
import { loadConfig } from "../config";

describe("Модуль конфигурации", () => {
  describe("loadConfig", () => {
    it("должна загружать конфигурацию с корректными значениями", () => {
      const cfg = loadConfig();

      expect(cfg.port).toBe(3001);
      expect(cfg.databaseUrl).toBeTruthy();
      expect(cfg.redisUrl).toBeTruthy();
      expect(cfg.jwtSecret).toBeTruthy();
      expect(cfg.jwtRefreshSecret).toBeTruthy();
    });

    it("должна корректно парсить TTL access-токена", () => {
      const cfg = loadConfig();
      /** 15m = 900 секунд */
      expect(cfg.accessTokenTtl).toBe(900);
    });

    it("должна корректно парсить TTL refresh-токена", () => {
      const cfg = loadConfig();
      /** 7d = 604800 секунд */
      expect(cfg.refreshTokenTtl).toBe(604800);
    });

    it("должна возвращать числовой порт", () => {
      const cfg = loadConfig();
      expect(typeof cfg.port).toBe("number");
      expect(Number.isInteger(cfg.port)).toBe(true);
    });
  });
});
