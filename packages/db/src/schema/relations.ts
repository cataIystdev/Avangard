/**
 * Связи (relations) между таблицами
 *
 * Определяет связи между всеми таблицами через Drizzle ORM relations().
 * Используется для relational queries (db.query.servers.findMany({with: ...})).
 *
 * Связи определяются отдельно от схем таблиц, как рекомендует документация:
 * это позволяет избежать циклических зависимостей и упрощает структуру.
 *
 * Граф связей:
 * - users: 1->N servers (владение), 1->N serverMembers, 1->N cards, 1->N memberRoles
 * - servers: N->1 users, 1->N serverMembers, 1->N categories, 1->N channels, 1->N boards, 1->N roles
 * - serverMembers: N->1 users, N->1 servers
 * - categories: N->1 servers, 1->N channels, 1->N categoryOverwrites
 * - channels: N->1 servers, N->1 categories, 1->N channelOverwrites
 * - boards: N->1 servers, 1->N boardColumns
 * - boardColumns: N->1 boards, 1->N cards
 * - cards: N->1 boardColumns, N->1 users
 * - roles: N->1 servers, 1->N memberRoles, 1->N channelOverwrites, 1->N categoryOverwrites
 * - memberRoles: N->1 users, N->1 servers, N->1 roles
 * - channelOverwrites: N->1 channels
 * - categoryOverwrites: N->1 categories
 *
 * @module schema/relations
 */

import { relations } from "drizzle-orm";
import { users } from "./users";
import { servers } from "./servers";
import { serverMembers } from "./server-members";
import { categories } from "./categories";
import { channels } from "./channels";
import { boards } from "./boards";
import { boardColumns } from "./board-columns";
import { cards } from "./cards";
import { roles } from "./roles";
import { memberRoles } from "./member-roles";
import { channelOverwrites } from "./channel-overwrites";
import { categoryOverwrites } from "./category-overwrites";

/**
 * Связи таблицы users.
 *
 * - ownedServers: серверы, созданные пользователем (1->N)
 * - serverMemberships: записи участия в серверах (1->N)
 * - assignedCards: карточки, назначенные на пользователя (1->N)
 * - roleAssignments: назначения ролей пользователю (1->N)
 */
export const usersRelations = relations(users, ({ many }) => ({
  ownedServers: many(servers),
  serverMemberships: many(serverMembers),
  assignedCards: many(cards),
  roleAssignments: many(memberRoles),
}));

/**
 * Связи таблицы servers.
 *
 * - owner: владелец сервера (N->1 users)
 * - members: участники сервера (1->N serverMembers)
 * - categories: категории каналов (1->N categories)
 * - channels: все каналы сервера (1->N channels)
 * - boards: Kanban-доски сервера (1->N boards)
 * - roles: роли сервера (1->N roles)
 */
export const serversRelations = relations(servers, ({ one, many }) => ({
  owner: one(users, {
    fields: [servers.ownerId],
    references: [users.id],
  }),
  members: many(serverMembers),
  categories: many(categories),
  channels: many(channels),
  boards: many(boards),
  roles: many(roles),
}));

/**
 * Связи таблицы server_members.
 *
 * - user: пользователь-участник (N->1 users)
 * - server: сервер, в котором состоит участник (N->1 servers)
 */
export const serverMembersRelations = relations(serverMembers, ({ one }) => ({
  user: one(users, {
    fields: [serverMembers.userId],
    references: [users.id],
  }),
  server: one(servers, {
    fields: [serverMembers.serverId],
    references: [servers.id],
  }),
}));

/**
 * Связи таблицы categories.
 *
 * - server: сервер, которому принадлежит категория (N->1 servers)
 * - channels: каналы внутри категории (1->N channels)
 * - overwrites: переопределения прав для этой категории (1->N categoryOverwrites)
 */
export const categoriesRelations = relations(categories, ({ one, many }) => ({
  server: one(servers, {
    fields: [categories.serverId],
    references: [servers.id],
  }),
  channels: many(channels),
  overwrites: many(categoryOverwrites),
}));

/**
 * Связи таблицы channels.
 *
 * - server: сервер, которому принадлежит канал (N->1 servers)
 * - category: категория, в которую входит канал (N->1 categories, nullable)
 * - overwrites: переопределения прав для этого канала (1->N channelOverwrites)
 */
export const channelsRelations = relations(channels, ({ one, many }) => ({
  server: one(servers, {
    fields: [channels.serverId],
    references: [servers.id],
  }),
  category: one(categories, {
    fields: [channels.categoryId],
    references: [categories.id],
  }),
  overwrites: many(channelOverwrites),
}));

/**
 * Связи таблицы boards.
 *
 * - server: сервер, которому принадлежит доска (N->1 servers)
 * - columns: колонки внутри доски (1->N boardColumns)
 */
export const boardsRelations = relations(boards, ({ one, many }) => ({
  server: one(servers, {
    fields: [boards.serverId],
    references: [servers.id],
  }),
  columns: many(boardColumns),
}));

/**
 * Связи таблицы board_columns.
 *
 * - board: доска, которой принадлежит колонка (N->1 boards)
 * - cards: карточки внутри колонки (1->N cards)
 */
export const boardColumnsRelations = relations(boardColumns, ({ one, many }) => ({
  board: one(boards, {
    fields: [boardColumns.boardId],
    references: [boards.id],
  }),
  cards: many(cards),
}));

/**
 * Связи таблицы cards.
 *
 * - column: колонка, в которой находится карточка (N->1 boardColumns)
 * - assignee: пользователь, которому назначена карточка (N->1 users, nullable)
 */
export const cardsRelations = relations(cards, ({ one }) => ({
  column: one(boardColumns, {
    fields: [cards.columnId],
    references: [boardColumns.id],
  }),
  assignee: one(users, {
    fields: [cards.assigneeId],
    references: [users.id],
  }),
}));

/**
 * Связи таблицы roles.
 *
 * - server: сервер, которому принадлежит роль (N->1 servers)
 * - assignments: назначения этой роли участникам (1->N memberRoles)
 */
export const rolesRelations = relations(roles, ({ one, many }) => ({
  server: one(servers, {
    fields: [roles.serverId],
    references: [servers.id],
  }),
  assignments: many(memberRoles),
}));

/**
 * Связи таблицы member_roles.
 *
 * - user: пользователь, которому назначена роль (N->1 users)
 * - server: сервер назначения (N->1 servers)
 * - role: назначенная роль (N->1 roles)
 */
export const memberRolesRelations = relations(memberRoles, ({ one }) => ({
  user: one(users, {
    fields: [memberRoles.userId],
    references: [users.id],
  }),
  server: one(servers, {
    fields: [memberRoles.serverId],
    references: [servers.id],
  }),
  role: one(roles, {
    fields: [memberRoles.roleId],
    references: [roles.id],
  }),
}));

/**
 * Связи таблицы channel_overwrites.
 *
 * - channel: канал, для которого действует переопределение (N->1 channels)
 */
export const channelOverwritesRelations = relations(channelOverwrites, ({ one }) => ({
  channel: one(channels, {
    fields: [channelOverwrites.channelId],
    references: [channels.id],
  }),
}));

/**
 * Связи таблицы category_overwrites.
 *
 * - category: категория, для которой действует переопределение (N->1 categories)
 */
export const categoryOverwritesRelations = relations(categoryOverwrites, ({ one }) => ({
  category: one(categories, {
    fields: [categoryOverwrites.categoryId],
    references: [categories.id],
  }),
}));
