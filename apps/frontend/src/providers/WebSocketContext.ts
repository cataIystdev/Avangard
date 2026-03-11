/**
 * Контекст WebSocket
 *
 * Выделен в отдельный файл для совместимости с Fast Refresh
 * (компоненты и контексты не должны экспортироваться из одного файла).
 *
 * @module providers/WebSocketContext
 */

import { createContext } from "react";

/**
 * Интерфейс контекста WebSocket.
 */
export interface WebSocketContextValue {
  /** Отправка события TYPING_START для указанного канала */
  sendTypingStart: (channelId: string) => void;
  /** Отправка события TYPING_STOP для указанного канала */
  sendTypingStop: (channelId: string) => void;
  /** Переподключение WebSocket (для подписки на новые каналы) */
  reconnect: () => void;
}

/**
 * React-контекст для WebSocket-соединения.
 */
export const WebSocketContext = createContext<WebSocketContextValue>({
  sendTypingStart: () => {},
  sendTypingStop: () => {},
  reconnect: () => {},
});
