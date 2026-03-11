/**
 * Главный экспортный модуль пакета @avangard/types
 *
 * Реэкспортирует все типы, интерфейсы, DTO и перечисления,
 * предоставляя единую точку входа для импорта общих типов.
 *
 * @example
 * ```typescript
 * import { IUser, IServer, IMessage, HttpStatus, ServerRole } from "@avangard/types";
 * ```
 *
 * @module index
 */

export type { IUser, IUserPublic } from "./user";
export type {
  RegisterBody,
  LoginBody,
  RefreshBody,
  TokenPair,
  JwtPayload,
  AuthResponse,
} from "./auth";
export type { ApiResponse, ApiError } from "./common";
export { HttpStatus, AuthErrorCode, CoreErrorCode, MessagesErrorCode } from "./common";

export type {
  IServer,
  IServerWithDetails,
  ICategory,
  IChannel,
  IServerMember,
  CreateServerBody,
  CreateChannelBody,
} from "./server";
export { ServerRole, ChannelType } from "./server";

export type { IMessage, SendMessageBody, GetMessagesQuery } from "./message";

export type {
  MessageCreateEventData,
  UserTypingEventData,
  ClientToServerEvent,
  MessageCreateEvent,
  UserTypingEvent,
  ServerToClientEvent,
} from "./ws-events";
export { ServerEventType, ClientEventType } from "./ws-events";
export type { VoiceStateUpdateEvent, BoardUpdateEvent } from "./ws-events";

export * from "./storage";
export * from "./search";
export * from "./voice";
export * from "./board";
export * from "./permissions";
