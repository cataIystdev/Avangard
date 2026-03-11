/**
 * Юнит-тесты калькулятора прав доступа (PermissionCalculator)
 *
 * Покрывает все ключевые сценарии:
 * 1. Вычисление базовых прав (OR ролей)
 * 2. ADMINISTRATOR shortcut (полный доступ)
 * 3. Применение переопределений (deny/allow)
 * 4. Приоритет MEMBER-переопределений над ROLE
 * 5. Иерархия Base -> Category -> Channel
 * 6. Пустые переопределения = базовые права
 *
 * @module __tests__/permission-calculator
 */

import { describe, it, expect } from "bun:test";
import { Permissions, ALL_PERMISSIONS } from "@avangard/types";
import {
  computeBasePermissions,
  applyOverwrites,
} from "../utils/permission-calculator";
import type { Role } from "@avangard/db";

/**
 * Вспомогательная функция для создания мок-роли.
 */
function mockRole(overrides: Partial<Role> = {}): Role {
  return {
    id: overrides.id ?? "role-1",
    serverId: overrides.serverId ?? "server-1",
    name: overrides.name ?? "Test Role",
    color: overrides.color ?? "#99aab5",
    position: overrides.position ?? 1,
    permissions: overrides.permissions ?? 0,
    isHoisted: overrides.isHoisted ?? false,
  };
}

describe("computeBasePermissions", () => {
  it("возвращает права @everyone при пустом наборе ролей", () => {
    const everyonePerms = Number(Permissions.VIEW_CHANNEL | Permissions.SEND_MESSAGES);
    const everyone = mockRole({ permissions: everyonePerms, position: 0, name: "@everyone" });

    const result = computeBasePermissions([], everyone);

    expect(result & Permissions.VIEW_CHANNEL).toBe(Permissions.VIEW_CHANNEL);
    expect(result & Permissions.SEND_MESSAGES).toBe(Permissions.SEND_MESSAGES);
  });

  it("объединяет права всех ролей через OR", () => {
    const everyone = mockRole({ permissions: Number(Permissions.VIEW_CHANNEL), position: 0 });
    const role1 = mockRole({
      id: "role-1",
      permissions: Number(Permissions.SEND_MESSAGES),
      position: 1,
    });
    const role2 = mockRole({
      id: "role-2",
      permissions: Number(Permissions.ATTACH_FILES),
      position: 2,
    });

    const result = computeBasePermissions([role1, role2], everyone);

    expect(result & Permissions.VIEW_CHANNEL).toBe(Permissions.VIEW_CHANNEL);
    expect(result & Permissions.SEND_MESSAGES).toBe(Permissions.SEND_MESSAGES);
    expect(result & Permissions.ATTACH_FILES).toBe(Permissions.ATTACH_FILES);
  });

  it("ADMINISTRATOR дает полный доступ (ALL_PERMISSIONS)", () => {
    const everyone = mockRole({ permissions: 0, position: 0 });
    const adminRole = mockRole({
      permissions: Number(Permissions.ADMINISTRATOR),
      position: 1,
    });

    const result = computeBasePermissions([adminRole], everyone);

    expect(result).toBe(ALL_PERMISSIONS);
  });

  it("возвращает 0 если нет ролей и нет @everyone", () => {
    const result = computeBasePermissions([], null);
    expect(result).toBe(0n);
  });
});

describe("applyOverwrites", () => {
  it("deny снимает биты с базовых прав", () => {
    const base = Permissions.VIEW_CHANNEL | Permissions.SEND_MESSAGES;
    const overwrites = [
      {
        subjectId: "role-1",
        subjectType: "ROLE",
        allow: 0,
        deny: Number(Permissions.SEND_MESSAGES),
      },
    ];

    const result = applyOverwrites(base, overwrites, new Set(["role-1"]), "user-1");

    expect(result & Permissions.VIEW_CHANNEL).toBe(Permissions.VIEW_CHANNEL);
    expect(result & Permissions.SEND_MESSAGES).toBe(0n);
  });

  it("allow добавляет биты к правам", () => {
    const base = Permissions.VIEW_CHANNEL;
    const overwrites = [
      {
        subjectId: "role-1",
        subjectType: "ROLE",
        allow: Number(Permissions.SEND_MESSAGES),
        deny: 0,
      },
    ];

    const result = applyOverwrites(base, overwrites, new Set(["role-1"]), "user-1");

    expect(result & Permissions.VIEW_CHANNEL).toBe(Permissions.VIEW_CHANNEL);
    expect(result & Permissions.SEND_MESSAGES).toBe(Permissions.SEND_MESSAGES);
  });

  it("MEMBER-переопределение имеет приоритет над ROLE", () => {
    const base = Permissions.VIEW_CHANNEL | Permissions.SEND_MESSAGES;
    const overwrites = [
      {
        subjectId: "role-1",
        subjectType: "ROLE",
        allow: 0,
        deny: Number(Permissions.SEND_MESSAGES),
      },
      {
        subjectId: "user-1",
        subjectType: "MEMBER",
        allow: Number(Permissions.SEND_MESSAGES),
        deny: 0,
      },
    ];

    const result = applyOverwrites(base, overwrites, new Set(["role-1"]), "user-1");

    /** ROLE deny снимает SEND_MESSAGES, но MEMBER allow восстанавливает */
    expect(result & Permissions.SEND_MESSAGES).toBe(Permissions.SEND_MESSAGES);
  });

  it("агрегирует deny/allow нескольких ролей", () => {
    const base = Permissions.VIEW_CHANNEL | Permissions.SEND_MESSAGES | Permissions.ATTACH_FILES;
    const overwrites = [
      {
        subjectId: "role-1",
        subjectType: "ROLE",
        allow: 0,
        deny: Number(Permissions.SEND_MESSAGES),
      },
      {
        subjectId: "role-2",
        subjectType: "ROLE",
        allow: Number(Permissions.EMBED_LINKS),
        deny: Number(Permissions.ATTACH_FILES),
      },
    ];

    const result = applyOverwrites(
      base,
      overwrites,
      new Set(["role-1", "role-2"]),
      "user-1"
    );

    expect(result & Permissions.VIEW_CHANNEL).toBe(Permissions.VIEW_CHANNEL);
    expect(result & Permissions.SEND_MESSAGES).toBe(0n);
    expect(result & Permissions.ATTACH_FILES).toBe(0n);
    expect(result & Permissions.EMBED_LINKS).toBe(Permissions.EMBED_LINKS);
  });

  it("игнорирует переопределения для ролей, не принадлежащих пользователю", () => {
    const base = Permissions.VIEW_CHANNEL | Permissions.SEND_MESSAGES;
    const overwrites = [
      {
        subjectId: "other-role",
        subjectType: "ROLE",
        allow: 0,
        deny: Number(Permissions.SEND_MESSAGES),
      },
    ];

    const result = applyOverwrites(base, overwrites, new Set(["role-1"]), "user-1");

    /** other-role не принадлежит пользователю, deny не применяется */
    expect(result & Permissions.SEND_MESSAGES).toBe(Permissions.SEND_MESSAGES);
  });

  it("пустые переопределения не меняют права", () => {
    const base = Permissions.VIEW_CHANNEL | Permissions.SEND_MESSAGES;

    const result = applyOverwrites(base, [], new Set(["role-1"]), "user-1");

    expect(result).toBe(base);
  });

  it("MEMBER deny перекрывает ROLE allow", () => {
    const base = Permissions.VIEW_CHANNEL;
    const overwrites = [
      {
        subjectId: "role-1",
        subjectType: "ROLE",
        allow: Number(Permissions.SEND_MESSAGES),
        deny: 0,
      },
      {
        subjectId: "user-1",
        subjectType: "MEMBER",
        allow: 0,
        deny: Number(Permissions.SEND_MESSAGES),
      },
    ];

    const result = applyOverwrites(base, overwrites, new Set(["role-1"]), "user-1");

    /** ROLE allow добавляет SEND_MESSAGES, но MEMBER deny снимает */
    expect(result & Permissions.SEND_MESSAGES).toBe(0n);
  });

  it("channel overwrite перекрывает category overwrite при последовательном применении", () => {
    const base = Permissions.VIEW_CHANNEL | Permissions.SEND_MESSAGES;

    /** Категория запрещает SEND_MESSAGES */
    const categoryOverwrites = [
      {
        subjectId: "role-1",
        subjectType: "ROLE",
        allow: 0,
        deny: Number(Permissions.SEND_MESSAGES),
      },
    ];

    /** Канал разрешает SEND_MESSAGES */
    const channelOverwrites = [
      {
        subjectId: "role-1",
        subjectType: "ROLE",
        allow: Number(Permissions.SEND_MESSAGES),
        deny: 0,
      },
    ];

    /** Применяем последовательно: сначала category, затем channel */
    let permissions = applyOverwrites(base, categoryOverwrites, new Set(["role-1"]), "user-1");
    expect(permissions & Permissions.SEND_MESSAGES).toBe(0n);

    permissions = applyOverwrites(permissions, channelOverwrites, new Set(["role-1"]), "user-1");

    /** Channel overwrite разрешает обратно */
    expect(permissions & Permissions.SEND_MESSAGES).toBe(Permissions.SEND_MESSAGES);
  });
});
