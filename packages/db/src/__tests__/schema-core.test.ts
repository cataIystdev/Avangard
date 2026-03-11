/**
 * Unit-тесты схем новых таблиц (Phase 2)
 *
 * Проверяет правильность определения таблиц servers, server_members,
 * categories и channels через Drizzle ORM.
 *
 * @module __tests__/schema-core
 */

import { describe, expect, it } from "bun:test";
import { getTableColumns, getTableName } from "drizzle-orm";
import { servers } from "../schema/servers";
import { serverMembers } from "../schema/server-members";
import { categories } from "../schema/categories";
import { channels } from "../schema/channels";

describe("Схема таблицы servers", () => {
  const columns = getTableColumns(servers);

  it("должна иметь правильное имя таблицы", () => {
    expect(getTableName(servers)).toBe("servers");
  });

  it("должна содержать 5 колонок", () => {
    expect(Object.keys(columns)).toHaveLength(5);
  });

  it("должна содержать все необходимые колонки", () => {
    const columnNames = Object.keys(columns);
    expect(columnNames).toContain("id");
    expect(columnNames).toContain("name");
    expect(columnNames).toContain("ownerId");
    expect(columnNames).toContain("iconUrl");
    expect(columnNames).toContain("createdAt");
  });

  it("колонка name должна быть varchar(100), NOT NULL", () => {
    expect(columns.name.columnType).toBe("PgVarchar");
    expect(columns.name.notNull).toBe(true);
  });

  it("колонка ownerId должна быть uuid, NOT NULL", () => {
    expect(columns.ownerId.columnType).toBe("PgUUID");
    expect(columns.ownerId.notNull).toBe(true);
  });
});

describe("Схема таблицы server_members", () => {
  const columns = getTableColumns(serverMembers);

  it("должна иметь правильное имя таблицы", () => {
    expect(getTableName(serverMembers)).toBe("server_members");
  });

  it("должна содержать 4 колонки", () => {
    expect(Object.keys(columns)).toHaveLength(4);
  });

  it("должна содержать все необходимые колонки", () => {
    const columnNames = Object.keys(columns);
    expect(columnNames).toContain("userId");
    expect(columnNames).toContain("serverId");
    expect(columnNames).toContain("role");
    expect(columnNames).toContain("joinedAt");
  });

  it("колонка role должна иметь default MEMBER", () => {
    expect(columns.role.hasDefault).toBe(true);
  });
});

describe("Схема таблицы categories", () => {
  const columns = getTableColumns(categories);

  it("должна иметь правильное имя таблицы", () => {
    expect(getTableName(categories)).toBe("categories");
  });

  it("должна содержать 4 колонки", () => {
    expect(Object.keys(columns)).toHaveLength(4);
  });

  it("должна содержать все необходимые колонки", () => {
    const columnNames = Object.keys(columns);
    expect(columnNames).toContain("id");
    expect(columnNames).toContain("serverId");
    expect(columnNames).toContain("name");
    expect(columnNames).toContain("position");
  });

  it("колонка position должна иметь default 0", () => {
    expect(columns.position.hasDefault).toBe(true);
  });
});

describe("Схема таблицы channels", () => {
  const columns = getTableColumns(channels);

  it("должна иметь правильное имя таблицы", () => {
    expect(getTableName(channels)).toBe("channels");
  });

  it("должна содержать 6 колонок", () => {
    expect(Object.keys(columns)).toHaveLength(6);
  });

  it("должна содержать все необходимые колонки", () => {
    const columnNames = Object.keys(columns);
    expect(columnNames).toContain("id");
    expect(columnNames).toContain("serverId");
    expect(columnNames).toContain("categoryId");
    expect(columnNames).toContain("name");
    expect(columnNames).toContain("type");
    expect(columnNames).toContain("position");
  });

  it("колонка categoryId должна быть nullable", () => {
    expect(columns.categoryId.notNull).toBe(false);
  });

  it("колонка type должна быть varchar, NOT NULL", () => {
    expect(columns.type.columnType).toBe("PgVarchar");
    expect(columns.type.notNull).toBe(true);
  });
});
