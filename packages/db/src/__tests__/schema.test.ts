/**
 * Unit-тесты для схемы таблицы users
 *
 * Проверяет корректность определения Drizzle-схемы:
 * наличие всех колонок, их типы, ограничения (NOT NULL, UNIQUE, DEFAULT).
 *
 * @module __tests__/schema
 */

import { describe, expect, it } from "bun:test";
import { getTableColumns, getTableName } from "drizzle-orm";
import { users } from "../schema/users";

describe("Схема таблицы users", () => {
  /** Получаем метаданные колонок для тестирования */
  const columns = getTableColumns(users);

  it("должна иметь правильное имя таблицы", () => {
    expect(getTableName(users)).toBe("users");
  });

  it("должна содержать все необходимые колонки", () => {
    const columnNames = Object.keys(columns);
    expect(columnNames).toContain("id");
    expect(columnNames).toContain("username");
    expect(columnNames).toContain("email");
    expect(columnNames).toContain("passwordHash");
    expect(columnNames).toContain("avatarUrl");
    expect(columnNames).toContain("profileThemeSvg");
    expect(columnNames).toContain("createdAt");
  });

  it("колонка id должна быть UUID с default", () => {
    expect(columns.id.dataType).toBe("string");
    expect(columns.id.columnType).toBe("PgUUID");
    expect(columns.id.hasDefault).toBe(true);
  });

  it("колонка username должна быть varchar(32), NOT NULL, UNIQUE", () => {
    expect(columns.username.columnType).toBe("PgVarchar");
    expect(columns.username.notNull).toBe(true);
    expect(columns.username.isUnique).toBe(true);
  });

  it("колонка email должна быть varchar(255), NOT NULL, UNIQUE", () => {
    expect(columns.email.columnType).toBe("PgVarchar");
    expect(columns.email.notNull).toBe(true);
    expect(columns.email.isUnique).toBe(true);
  });

  it("колонка passwordHash должна быть text, NOT NULL", () => {
    expect(columns.passwordHash.columnType).toBe("PgText");
    expect(columns.passwordHash.notNull).toBe(true);
    expect(columns.passwordHash.name).toBe("password_hash");
  });

  it("колонка avatarUrl должна быть text, NULLABLE", () => {
    expect(columns.avatarUrl.columnType).toBe("PgText");
    expect(columns.avatarUrl.notNull).toBe(false);
    expect(columns.avatarUrl.name).toBe("avatar_url");
  });

  it("колонка createdAt должна быть timestamp с DEFAULT NOW(), NOT NULL", () => {
    expect(columns.createdAt.columnType).toBe("PgTimestamp");
    expect(columns.createdAt.notNull).toBe(true);
    expect(columns.createdAt.hasDefault).toBe(true);
    expect(columns.createdAt.name).toBe("created_at");
  });

  it("должна иметь ровно 7 колонок", () => {
    expect(Object.keys(columns)).toHaveLength(7);
  });
});
