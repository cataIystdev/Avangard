/**
 * Тесты Zustand-стора useTypingStore
 *
 * Проверяет логику добавления/удаления пользователей из списка
 * печатающих, автоудаление через таймаут и получение списка.
 *
 * @module __tests__/useTypingStore
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { useTypingStore } from "@/store/useTypingStore";

describe("useTypingStore", () => {
  beforeEach(() => {
    /** Очистка стора перед каждым тестом */
    useTypingStore.setState({ typingUsers: new Map() });
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("добавляет пользователя в список печатающих", () => {
    const { addTyping, getTyping } = useTypingStore.getState();
    addTyping("channel-1", "user-1");
    expect(getTyping("channel-1")).toEqual(["user-1"]);
  });

  it("добавляет нескольких пользователей в один канал", () => {
    const { addTyping, getTyping } = useTypingStore.getState();
    addTyping("channel-1", "user-1");
    addTyping("channel-1", "user-2");
    expect(getTyping("channel-1")).toContain("user-1");
    expect(getTyping("channel-1")).toContain("user-2");
    expect(getTyping("channel-1")).toHaveLength(2);
  });

  it("удаляет пользователя из списка", () => {
    const { addTyping, removeTyping, getTyping } = useTypingStore.getState();
    addTyping("channel-1", "user-1");
    removeTyping("channel-1", "user-1");
    expect(getTyping("channel-1")).toEqual([]);
  });

  it("автоудаление через 3 секунды", () => {
    const { addTyping, getTyping } = useTypingStore.getState();
    addTyping("channel-1", "user-1");
    expect(getTyping("channel-1")).toHaveLength(1);

    vi.advanceTimersByTime(3000);
    expect(useTypingStore.getState().getTyping("channel-1")).toEqual([]);
  });

  it("сброс таймера при повторном addTyping", () => {
    const { addTyping } = useTypingStore.getState();
    addTyping("channel-1", "user-1");

    vi.advanceTimersByTime(2000);
    useTypingStore.getState().addTyping("channel-1", "user-1");

    vi.advanceTimersByTime(2000);
    expect(useTypingStore.getState().getTyping("channel-1")).toHaveLength(1);

    vi.advanceTimersByTime(1000);
    expect(useTypingStore.getState().getTyping("channel-1")).toEqual([]);
  });

  it("изолирует каналы друг от друга", () => {
    const { addTyping, getTyping } = useTypingStore.getState();
    addTyping("channel-1", "user-1");
    addTyping("channel-2", "user-2");

    expect(getTyping("channel-1")).toEqual(["user-1"]);
    expect(getTyping("channel-2")).toEqual(["user-2"]);
  });

  it("возвращает пустой массив для неизвестного канала", () => {
    const { getTyping } = useTypingStore.getState();
    expect(getTyping("unknown-channel")).toEqual([]);
  });

  it("удаляет запись канала из Map при пустом Set", () => {
    const { addTyping, removeTyping } = useTypingStore.getState();
    addTyping("channel-1", "user-1");
    removeTyping("channel-1", "user-1");

    const typingUsers = useTypingStore.getState().typingUsers;
    expect(typingUsers.has("channel-1")).toBe(false);
  });
});
