/**
 * Типы событий WebSocket
 *
 * Определяет типизацию для real-time событий,
 * передаваемых между клиентом и WebSocket Gateway.
 *
 * Входящие события: клиент -> сервер (TYPING_START, TYPING_STOP).
 * Исходящие события: сервер -> клиент (MESSAGE_CREATE, USER_TYPING).
 *
 * Все события имеют единый формат: { type, data }.
 *
 * @module types/ws-events
 */

import type { IMessage } from "./message";
import type { VoiceStateUpdateData } from "./voice";
import type { BoardUpdateEventData } from "./board";

/**
 * Типы WebSocket-событий от сервера клиенту.
 */
export enum ServerEventType {
  /** Создано новое сообщение в канале */
  MESSAGE_CREATE = "MESSAGE_CREATE",

  /** Пользователь печатает в канале */
  USER_TYPING = "USER_TYPING",

  /** Обновление состояния участника голосового канала */
  VOICE_STATE_UPDATE = "VOICE_STATE_UPDATE",

  /** Обновление Kanban-доски (создание/удаление/перемещение карточек) */
  BOARD_UPDATE = "BOARD_UPDATE",

  /** Бот "думает" (загружает контекст, готовит запрос) */
  BOT_THINKING = "BOT_THINKING",
}

/**
 * Типы WebSocket-событий от клиента серверу.
 */
export enum ClientEventType {
  /** Пользователь начал печатать */
  TYPING_START = "TYPING_START",

  /** Пользователь прекратил печатать */
  TYPING_STOP = "TYPING_STOP",
}

/**
 * Данные события создания сообщения.
 *
 * Содержит полный объект сообщения, включая его идентификатор,
 * канал, отправителя, содержимое и временную метку.
 */
export interface MessageCreateEventData extends IMessage {}

/**
 * Данные события набора текста.
 *
 * Сообщает, какой пользователь печатает в каком канале.
 */
export interface UserTypingEventData {
  /** Идентификатор канала */
  channelId: string;

  /** Идентификатор пользователя, который печатает */
  userId: string;
}

/**
 * Событие от клиента: начало/остановка набора текста.
 */
export interface ClientToServerEvent {
  /** Тип события (TYPING_START или TYPING_STOP) */
  type: ClientEventType;

  /** Данные события */
  data: {
    /** Идентификатор канала, в котором происходит набор */
    channelId: string;
  };
}

/**
 * Событие создания сообщения (сервер -> клиент).
 */
export interface MessageCreateEvent {
  /** Тип события */
  type: ServerEventType.MESSAGE_CREATE;

  /** Данные сообщения */
  data: MessageCreateEventData;
}

/**
 * Событие набора текста (сервер -> клиент).
 */
export interface UserTypingEvent {
  /** Тип события */
  type: ServerEventType.USER_TYPING;

  /** Данные о печатающем пользователе */
  data: UserTypingEventData;
}

/**
 * Событие обновления состояния голосового канала (сервер -> клиент).
 */
export interface VoiceStateUpdateEvent {
  /** Тип события */
  type: ServerEventType.VOICE_STATE_UPDATE;

  /** Данные о состоянии участника */
  data: VoiceStateUpdateData;
}

/**
 * Событие обновления Kanban-доски (сервер -> клиент).
 */
export interface BoardUpdateEvent {
  /** Тип события */
  type: ServerEventType.BOARD_UPDATE;

  /** Данные обновления доски */
  data: BoardUpdateEventData;
}

/**
 * Событие "бот думает" (сервер -> клиент).
 * Аналогично USER_TYPING, но отображается как "думает...".
 */
export interface BotThinkingEvent {
  /** Тип события */
  type: ServerEventType.BOT_THINKING;

  /** Данные (channelId + userId бота) */
  data: UserTypingEventData;
}

/**
 * Объединённый тип исходящих событий (сервер -> клиент).
 */
export type ServerToClientEvent =
  | MessageCreateEvent
  | UserTypingEvent
  | VoiceStateUpdateEvent
  | BoardUpdateEvent
  | BotThinkingEvent;
