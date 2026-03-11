/**
 * Zustand-стор индикатора набора текста и "думает"
 *
 * Отслеживает, какие пользователи печатают/думают в каких каналах.
 * Автоматически удаляет запись через 3 (typing) или 15 (thinking) секунд.
 *
 * @module store/useTypingStore
 */

import { create } from "zustand";

/** Таймеры автоудаления для каждого пользователя в каждом канале */
const typingTimers = new Map<string, ReturnType<typeof setTimeout>>();
const thinkingTimers = new Map<string, ReturnType<typeof setTimeout>>();

/** Генерация ключа таймера */
function timerKey(channelId: string, userId: string): string {
  return `${channelId}:${userId}`;
}

/** Состояние стора */
interface TypingState {
  /** Карта: channelId -> Set<userId> печатающих */
  typingUsers: Map<string, Set<string>>;

  /** Карта: channelId -> Set<userId> думающих (бот) */
  thinkingUsers: Map<string, Set<string>>;

  /** Добавить пользователя в список печатающих */
  addTyping: (channelId: string, userId: string) => void;

  /** Удалить пользователя из списка печатающих */
  removeTyping: (channelId: string, userId: string) => void;

  /** Добавить пользователя в список думающих */
  addThinking: (channelId: string, userId: string) => void;

  /** Удалить пользователя из списка думающих */
  removeThinking: (channelId: string, userId: string) => void;

  /** Получить список печатающих пользователей канала */
  getTyping: (channelId: string) => string[];
}

/**
 * Стор индикатора набора текста.
 *
 * При получении события USER_TYPING от WebSocket:
 * - addTyping() добавляет userId в Set для channelId
 * - Устанавливается таймер на 3с для автоудаления
 *
 * При получении события BOT_THINKING:
 * - addThinking() добавляет userId в Set
 * - Таймер на 15с для автоудаления (бот может думать дольше)
 * - При USER_TYPING от бота → removeThinking + addTyping
 */
export const useTypingStore = create<TypingState>((set, get) => ({
  typingUsers: new Map(),
  thinkingUsers: new Map(),

  addTyping: (channelId: string, userId: string) => {
    const key = timerKey(channelId, userId);

    // Если бот начал печатать — убираем его из "думающих"
    get().removeThinking(channelId, userId);

    const existing = typingTimers.get(key);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      get().removeTyping(channelId, userId);
      typingTimers.delete(key);
    }, 3000);
    typingTimers.set(key, timer);

    set((state) => {
      const newMap = new Map(state.typingUsers);
      const users = new Set(newMap.get(channelId) || []);
      users.add(userId);
      newMap.set(channelId, users);
      return { typingUsers: newMap };
    });
  },

  removeTyping: (channelId: string, userId: string) => {
    const key = timerKey(channelId, userId);
    const existing = typingTimers.get(key);
    if (existing) {
      clearTimeout(existing);
      typingTimers.delete(key);
    }

    set((state) => {
      const newMap = new Map(state.typingUsers);
      const users = newMap.get(channelId);
      if (users) {
        users.delete(userId);
        if (users.size === 0) {
          newMap.delete(channelId);
        }
      }
      return { typingUsers: newMap };
    });
  },

  addThinking: (channelId: string, userId: string) => {
    const key = timerKey(channelId, userId);

    const existing = thinkingTimers.get(key);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      get().removeThinking(channelId, userId);
      thinkingTimers.delete(key);
    }, 15000);
    thinkingTimers.set(key, timer);

    set((state) => {
      const newMap = new Map(state.thinkingUsers);
      const users = new Set(newMap.get(channelId) || []);
      users.add(userId);
      newMap.set(channelId, users);
      return { thinkingUsers: newMap };
    });
  },

  removeThinking: (channelId: string, userId: string) => {
    const key = timerKey(channelId, userId);
    const existing = thinkingTimers.get(key);
    if (existing) {
      clearTimeout(existing);
      thinkingTimers.delete(key);
    }

    set((state) => {
      const newMap = new Map(state.thinkingUsers);
      const users = newMap.get(channelId);
      if (users) {
        users.delete(userId);
        if (users.size === 0) {
          newMap.delete(channelId);
        }
      }
      return { thinkingUsers: newMap };
    });
  },

  getTyping: (channelId: string) => {
    const users = get().typingUsers.get(channelId);
    return users ? Array.from(users) : [];
  },
}));
