/**
 * Реэкспорт всех типов приложения
 *
 * Централизует импорт типов из отдельных модулей.
 *
 * @module types
 */

export type { User } from "./user";

export type {
  AuthData,
  ApiResponse,
  RegisterBody,
  LoginBody,
} from "./auth";

export type {
  ChannelType,
  ServerRole,
  Server,
  Category,
  Channel,
  ServerWithDetails,
  CreateServerBody,
  CreateChannelBody,
} from "./server";

export type { Message, SendMessageBody } from "./message";

export type {
  IBoard,
  IBoardColumn,
  ICard,
  IBoardColumnWithCards,
  IBoardWithDetails,
  BoardAction,
  BoardUpdateEventData,
} from "./board";

export type {
  IRole,
  IOverwrite,
  SubjectType,
  TriState,
  PermissionGroup,
  PermissionMeta,
  CreateRoleBody,
  UpdateRoleBody,
  UpsertOverwriteBody,
} from "./permissions";
