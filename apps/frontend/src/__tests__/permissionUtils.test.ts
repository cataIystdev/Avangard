/**
 * Unit-тесты для permissionUtils
 *
 * Тестирует побитовые операции с масками прав:
 * hasPermission, addPermission, removePermission,
 * togglePermission, getTriState, setTriState.
 *
 * @module __tests__/permissionUtils.test
 */

import { describe, it, expect } from "vitest";
import {
  toBigInt,
  hasPermission,
  addPermission,
  removePermission,
  togglePermission,
  getTriState,
  setTriState,
} from "../utils/permissionUtils";
import { Permissions } from "../types/permissions";

describe("permissionUtils", () => {
  describe("toBigInt", () => {
    it("конвертирует строку в bigint", () => {
      expect(toBigInt("42")).toBe(42n);
    });

    it("пропускает уже bigint", () => {
      expect(toBigInt(42n)).toBe(42n);
    });

    it("возвращает 0n для невалидной строки", () => {
      expect(toBigInt("invalid")).toBe(0n);
    });

    it("конвертирует '0' в 0n", () => {
      expect(toBigInt("0")).toBe(0n);
    });
  });

  describe("hasPermission", () => {
    it("обнаруживает установленный бит", () => {
      const mask = (Permissions.SEND_MESSAGES | Permissions.VIEW_CHANNEL).toString();
      expect(hasPermission(mask, Permissions.SEND_MESSAGES)).toBe(true);
      expect(hasPermission(mask, Permissions.VIEW_CHANNEL)).toBe(true);
    });

    it("не обнаруживает отсутствующий бит", () => {
      const mask = Permissions.SEND_MESSAGES.toString();
      expect(hasPermission(mask, Permissions.ADMINISTRATOR)).toBe(false);
    });

    it("работает с bigint маской", () => {
      expect(hasPermission(Permissions.ADMINISTRATOR, Permissions.ADMINISTRATOR)).toBe(true);
    });

    it("работает с пустой маской", () => {
      expect(hasPermission("0", Permissions.SEND_MESSAGES)).toBe(false);
    });
  });

  describe("addPermission", () => {
    it("добавляет бит к маске", () => {
      const result = addPermission("0", Permissions.SEND_MESSAGES);
      expect(hasPermission(result, Permissions.SEND_MESSAGES)).toBe(true);
    });

    it("не меняет уже установленный бит", () => {
      const mask = Permissions.SEND_MESSAGES.toString();
      const result = addPermission(mask, Permissions.SEND_MESSAGES);
      expect(result).toBe(mask);
    });

    it("сохраняет другие биты", () => {
      const mask = Permissions.VIEW_CHANNEL.toString();
      const result = addPermission(mask, Permissions.SEND_MESSAGES);
      expect(hasPermission(result, Permissions.VIEW_CHANNEL)).toBe(true);
      expect(hasPermission(result, Permissions.SEND_MESSAGES)).toBe(true);
    });
  });

  describe("removePermission", () => {
    it("снимает бит с маски", () => {
      const mask = (Permissions.SEND_MESSAGES | Permissions.VIEW_CHANNEL).toString();
      const result = removePermission(mask, Permissions.SEND_MESSAGES);
      expect(hasPermission(result, Permissions.SEND_MESSAGES)).toBe(false);
      expect(hasPermission(result, Permissions.VIEW_CHANNEL)).toBe(true);
    });

    it("не меняет маску если бит не установлен", () => {
      const mask = Permissions.VIEW_CHANNEL.toString();
      const result = removePermission(mask, Permissions.SEND_MESSAGES);
      expect(result).toBe(mask);
    });
  });

  describe("togglePermission", () => {
    it("включает выключенный бит", () => {
      const result = togglePermission("0", Permissions.SEND_MESSAGES);
      expect(hasPermission(result, Permissions.SEND_MESSAGES)).toBe(true);
    });

    it("выключает включенный бит", () => {
      const mask = Permissions.SEND_MESSAGES.toString();
      const result = togglePermission(mask, Permissions.SEND_MESSAGES);
      expect(hasPermission(result, Permissions.SEND_MESSAGES)).toBe(false);
    });
  });

  describe("getTriState", () => {
    it("возвращает DENY если бит в deny", () => {
      const deny = Permissions.SEND_MESSAGES.toString();
      expect(getTriState("0", deny, Permissions.SEND_MESSAGES)).toBe("DENY");
    });

    it("возвращает ALLOW если бит в allow", () => {
      const allow = Permissions.SEND_MESSAGES.toString();
      expect(getTriState(allow, "0", Permissions.SEND_MESSAGES)).toBe("ALLOW");
    });

    it("возвращает DEFAULT если бит нигде", () => {
      expect(getTriState("0", "0", Permissions.SEND_MESSAGES)).toBe("DEFAULT");
    });

    it("DENY приоритетнее ALLOW при проверке", () => {
      // Если бит есть и в allow и в deny, deny проверяется первым
      const both = Permissions.SEND_MESSAGES.toString();
      expect(getTriState(both, both, Permissions.SEND_MESSAGES)).toBe("DENY");
    });
  });

  describe("setTriState", () => {
    it("устанавливает DENY: бит в deny, снят из allow", () => {
      const allow = Permissions.SEND_MESSAGES.toString();
      const result = setTriState(allow, "0", Permissions.SEND_MESSAGES, "DENY");
      expect(hasPermission(result.deny, Permissions.SEND_MESSAGES)).toBe(true);
      expect(hasPermission(result.allow, Permissions.SEND_MESSAGES)).toBe(false);
    });

    it("устанавливает DEFAULT: бит снят из обеих масок", () => {
      const mask = Permissions.SEND_MESSAGES.toString();
      const result = setTriState(mask, mask, Permissions.SEND_MESSAGES, "DEFAULT");
      expect(hasPermission(result.allow, Permissions.SEND_MESSAGES)).toBe(false);
      expect(hasPermission(result.deny, Permissions.SEND_MESSAGES)).toBe(false);
    });

    it("устанавливает ALLOW: бит в allow, снят из deny", () => {
      const deny = Permissions.SEND_MESSAGES.toString();
      const result = setTriState("0", deny, Permissions.SEND_MESSAGES, "ALLOW");
      expect(hasPermission(result.allow, Permissions.SEND_MESSAGES)).toBe(true);
      expect(hasPermission(result.deny, Permissions.SEND_MESSAGES)).toBe(false);
    });

    it("сохраняет другие биты", () => {
      const allow = (Permissions.SEND_MESSAGES | Permissions.VIEW_CHANNEL).toString();
      const result = setTriState(allow, "0", Permissions.SEND_MESSAGES, "DENY");
      // VIEW_CHANNEL остался в allow
      expect(hasPermission(result.allow, Permissions.VIEW_CHANNEL)).toBe(true);
      // SEND_MESSAGES ушёл в deny
      expect(hasPermission(result.deny, Permissions.SEND_MESSAGES)).toBe(true);
    });

    it("возвращает строковые значения", () => {
      const result = setTriState("0", "0", Permissions.SEND_MESSAGES, "ALLOW");
      expect(typeof result.allow).toBe("string");
      expect(typeof result.deny).toBe("string");
    });
  });
});
