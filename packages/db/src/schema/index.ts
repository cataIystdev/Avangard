/**
 * Barrel-экспорт всех схем базы данных
 *
 * Реэкспортирует все таблицы, типы и связи из отдельных файлов схем,
 * предоставляя единую точку входа для импорта.
 *
 * @module schema
 */

export { users } from "./users";
export type { NewUser, User } from "./users";

export { servers } from "./servers";
export type { NewServer, Server } from "./servers";

export { serverMembers, SERVER_ROLES } from "./server-members";
export type { NewServerMember, ServerMember } from "./server-members";

export { categories } from "./categories";
export type { NewCategory, Category } from "./categories";

export { channels, CHANNEL_TYPES } from "./channels";
export type { NewChannel, Channel } from "./channels";

export { serverInvites } from "./server-invites";
export type { NewServerInvite, ServerInvite } from "./server-invites";

export { boards } from "./boards";
export type { NewBoard, Board } from "./boards";

export { boardColumns } from "./board-columns";
export type { NewBoardColumn, BoardColumn } from "./board-columns";

export { cards } from "./cards";
export type { NewCard, Card } from "./cards";

export { roles } from "./roles";
export type { NewRole, Role } from "./roles";

export { memberRoles } from "./member-roles";
export type { NewMemberRole, MemberRole } from "./member-roles";

export { channelOverwrites, SUBJECT_TYPES } from "./channel-overwrites";
export type { NewChannelOverwrite, ChannelOverwrite } from "./channel-overwrites";

export { categoryOverwrites } from "./category-overwrites";
export type { NewCategoryOverwrite, CategoryOverwrite } from "./category-overwrites";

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
} from "./relations";
