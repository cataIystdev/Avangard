/**
 * Хук доступа к WebSocket-контексту
 *
 * Предоставляет функции для отправки WS-событий (typing).
 * Выделен в отдельный файл для совместимости с Fast Refresh.
 *
 * @module hooks/useWebSocket
 */

import { useContext } from "react";
import { WebSocketContext, type WebSocketContextValue } from "@/providers/WebSocketContext";

/**
 * Возвращает функции отправки WebSocket-событий.
 *
 * @returns sendTypingStart, sendTypingStop
 */
export function useWebSocket(): WebSocketContextValue {
  return useContext(WebSocketContext);
}
