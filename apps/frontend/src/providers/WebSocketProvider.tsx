/**
 * WebSocket провайдер
 *
 * Глобальный React-компонент для управления WebSocket-соединением.
 * Подключение устанавливается при авторизации пользователя,
 * закрывается при логауте.
 *
 * Реализует:
 * - Автоматический реконнект с экспоненциальным backoff
 * - Обработку события MESSAGE_CREATE (обновление кэша React Query)
 * - Обработку события USER_TYPING (обновление useTypingStore)
 * - Отправку клиентских событий (TYPING_START/STOP)
 *
 * @module providers/WebSocketProvider
 */

import {
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/store/useAuthStore";
import { getAccessToken } from "@/api/axios";
import { useTypingStore } from "@/store/useTypingStore";
import { WebSocketContext } from "./WebSocketContext";
import type { Message } from "@/types";
import type { InfiniteData } from "@tanstack/react-query";

/**
 * Типы WebSocket-событий от сервера.
 */
const SERVER_EVENT = {
  MESSAGE_CREATE: "MESSAGE_CREATE",
  USER_TYPING: "USER_TYPING",
  BOARD_UPDATE: "BOARD_UPDATE",
  BOT_THINKING: "BOT_THINKING",
} as const;

/**
 * Типы WebSocket-событий от клиента.
 */
const CLIENT_EVENT = {
  TYPING_START: "TYPING_START",
  TYPING_STOP: "TYPING_STOP",
} as const;

/** Свойства провайдера */
interface WebSocketProviderProps {
  children: ReactNode;
}

/**
 * Провайдер WebSocket-соединения.
 *
 * Оборачивает дерево компонентов, предоставляя:
 * - Автоматическое подключение к ws-gateway при наличии токена
 * - Автореконнект при обрыве (экспоненциальный backoff: 1с -> 2с -> 4с -> max 30с)
 * - Синхронизацию входящих сообщений с React Query кэшем
 */
export function WebSocketProvider({ children }: WebSocketProviderProps) {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const addTyping = useTypingStore((s) => s.addTyping);
  const addThinking = useTypingStore((s) => s.addThinking);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const reconnectAttemptRef = useRef(0);
  const isUnmountedRef = useRef(false);
  const connectRef = useRef<(() => void) | undefined>(undefined);

  /**
   * Обработка входящего WS-сообщения.
   *
   * MESSAGE_CREATE: вставка нового сообщения в кэш React Query.
   * USER_TYPING: обновление стора useTypingStore.
   */
  const handleMessage = useCallback(
    (event: MessageEvent) => {
      try {
        const parsed = JSON.parse(event.data);

        if (parsed.type === SERVER_EVENT.MESSAGE_CREATE) {
          const message: Message = parsed.data;
          const queryKey = ["messages", message.channelId];

          /** Обновление кэша React Query без HTTP-запроса */
          queryClient.setQueryData<InfiniteData<Message[]>>(
            queryKey,
            (oldData) => {
              if (!oldData) return oldData;

              /** Проверка дубликата (REST-ответ может прийти раньше WS) */
              const allMessages = oldData.pages.flat();
              if (allMessages.some((m) => m.id === message.id)) {
                return oldData;
              }

              /** Вставка в первую страницу (новейшие сверху в кэше) */
              const newPages = [...oldData.pages];
              newPages[0] = [message, ...newPages[0]];

              return {
                ...oldData,
                pages: newPages,
              };
            }
          );
        }

        if (parsed.type === SERVER_EVENT.USER_TYPING) {
          const { channelId, userId } = parsed.data;
          addTyping(channelId, userId);
        }

        if (parsed.type === SERVER_EVENT.BOT_THINKING) {
          const { channelId, userId } = parsed.data;
          addThinking(channelId, userId);
        }

        /** BOARD_UPDATE: инвалидация кэша доски для real-time синхронизации */
        if (parsed.type === SERVER_EVENT.BOARD_UPDATE) {
          const { boardId, action } = parsed.data as { boardId: string; action: string };
          queryClient.invalidateQueries({ queryKey: ["board", boardId] });
          if (action === "BOARD_CREATED" || action === "BOARD_DELETED") {
            queryClient.invalidateQueries({ queryKey: ["boards"] });
          }
        }
      } catch {
        /** Игнорируем невалидный JSON */
      }
    },
    [queryClient, addTyping, addThinking]
  );

  /**
   * Устанавливает WebSocket-соединение.
   *
   * Реконнект с экспоненциальным backoff при обрыве.
   */
  useEffect(() => {
    connectRef.current = () => {
      const token = getAccessToken();
      if (!token || isUnmountedRef.current) return;

      /** Закрытие предыдущего соединения */
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }

      const wsUrl = `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws?token=${token}`;
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        reconnectAttemptRef.current = 0;
      };

      ws.onmessage = handleMessage;

      ws.onclose = (closeEvent) => {
        wsRef.current = null;

        /** Код 4001 = невалидный токен, не реконнектимся */
        if (closeEvent.code === 4001 || isUnmountedRef.current) return;

        /** Экспоненциальный backoff: 1с, 2с, 4с, ..., max 30с */
        const delay = Math.min(
          1000 * Math.pow(2, reconnectAttemptRef.current),
          30000
        );
        reconnectAttemptRef.current += 1;

        reconnectTimeoutRef.current = setTimeout(() => {
          if (!isUnmountedRef.current) {
            connectRef.current?.();
          }
        }, delay);
      };

      ws.onerror = () => {
        /** Ошибка приведёт к onclose, реконнект обработается там */
      };

      wsRef.current = ws;
    };
  }, [handleMessage]);

  /** Отправка JSON-события через WebSocket */
  const sendEvent = useCallback(
    (type: string, data: Record<string, unknown>) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type, data }));
      }
    },
    []
  );

  const sendTypingStart = useCallback(
    (channelId: string) => {
      sendEvent(CLIENT_EVENT.TYPING_START, { channelId });
    },
    [sendEvent]
  );

  const sendTypingStop = useCallback(
    (channelId: string) => {
      sendEvent(CLIENT_EVENT.TYPING_STOP, { channelId });
    },
    [sendEvent]
  );

  /**
   * Принудительное переподключение WebSocket.
   * Закрывает текущее соединение и устанавливает новое.
   * Используется при создании новых каналов для обновления подписок.
   */
  const reconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    reconnectAttemptRef.current = 0;
    connectRef.current?.();
  }, []);

  /** Эффект подключения/отключения */
  useEffect(() => {
    isUnmountedRef.current = false;

    if (isAuthenticated) {
      connectRef.current?.();
    } else {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    }

    return () => {
      isUnmountedRef.current = true;
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [isAuthenticated]);

  return (
    <WebSocketContext.Provider value={{ sendTypingStart, sendTypingStop, reconnect }}>
      {children}
    </WebSocketContext.Provider>
  );
}
