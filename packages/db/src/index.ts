/**
 * Главный экспортный модуль пакета @avangard/db
 *
 * Предоставляет единую точку входа для:
 * - Экземпляра Drizzle ORM (db) для выполнения запросов
 * - Подключения к PostgreSQL (connection) для управления соединением
 * - Всех схем таблиц, их типов, констант и связей
 * - Операторов Drizzle ORM для построения запросов
 *
 * @example
 * ```typescript
 * import { db, servers, channels, roles, eq } from "@avangard/db";
 *
 * const serverRoles = await db
 *   .select()
 *   .from(roles)
 *   .where(eq(roles.serverId, serverId));
 * ```
 *
 * @module index
 */

export { db, connection } from "./connection";

export { users } from "./schema";
export type { NewUser, User } from "./schema";

export { servers } from "./schema";
export type { NewServer, Server } from "./schema";

export { serverMembers, SERVER_ROLES } from "./schema";
export type { NewServerMember, ServerMember } from "./schema";

export { categories } from "./schema";
export type { NewCategory, Category } from "./schema";

export { channels, CHANNEL_TYPES } from "./schema";
export type { NewChannel, Channel } from "./schema";

export { serverInvites } from "./schema";
export type { NewServerInvite, ServerInvite } from "./schema";

export { boards } from "./schema";
export type { NewBoard, Board } from "./schema";

export { boardColumns } from "./schema";
export type { NewBoardColumn, BoardColumn } from "./schema";

export { cards } from "./schema";
export type { NewCard, Card } from "./schema";

export { roles } from "./schema";
export type { NewRole, Role } from "./schema";

export { memberRoles } from "./schema";
export type { NewMemberRole, MemberRole } from "./schema";

export { channelOverwrites, SUBJECT_TYPES } from "./schema";
export type { NewChannelOverwrite, ChannelOverwrite } from "./schema";

export { categoryOverwrites } from "./schema";
export type { NewCategoryOverwrite, CategoryOverwrite } from "./schema";

export {
  usersRelations,
  serversRelations,
  serverMembersRelations,
  categoriesRelations,
  channelsRelations,
  boardsRelations,
  boardColumnsRelations,
  cardsRelations,
  rolesRelations,
  memberRolesRelations,
  channelOverwritesRelations,
  categoryOverwritesRelations,
} from "./schema";

/**
 * Реэкспорт часто используемых операторов Drizzle ORM.
 *
 * Позволяет потребителям пакета (@avangard/db) не добавлять
 * drizzle-orm в свои зависимости для базовых операций.
 */
export { eq, and, or, ne, gt, gte, lt, lte, sql, inArray, desc, asc } from "drizzle-orm";
