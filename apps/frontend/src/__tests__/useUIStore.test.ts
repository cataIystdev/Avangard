/**
 * Тесты для useUIStore
 *
 * Проверяет корректность переключения модальных окон
 * создания серверов и каналов.
 *
 * @module __tests__/useUIStore
 */

import { describe, it, expect, beforeEach } from "vitest";
import { useUIStore } from "@/store/useUIStore";

describe("useUIStore", () => {
  /** Сброс стора перед каждым тестом */
  beforeEach(() => {
    useUIStore.setState({
      isCreateServerModalOpen: false,
      isCreateChannelModalOpen: false,
    });
  });

  it("модалка сервера: начальное состояние -- закрыта", () => {
    const state = useUIStore.getState();
    expect(state.isCreateServerModalOpen).toBe(false);
  });

  it("модалка сервера: открытие через openCreateServerModal", () => {
    useUIStore.getState().openCreateServerModal();
    expect(useUIStore.getState().isCreateServerModalOpen).toBe(true);
  });

  it("модалка сервера: закрытие через closeCreateServerModal", () => {
    useUIStore.getState().openCreateServerModal();
    useUIStore.getState().closeCreateServerModal();
    expect(useUIStore.getState().isCreateServerModalOpen).toBe(false);
  });

  it("модалка канала: начальное состояние -- закрыта", () => {
    const state = useUIStore.getState();
    expect(state.isCreateChannelModalOpen).toBe(false);
  });

  it("модалка канала: открытие через openCreateChannelModal", () => {
    useUIStore.getState().openCreateChannelModal();
    expect(useUIStore.getState().isCreateChannelModalOpen).toBe(true);
  });

  it("модалка канала: закрытие через closeCreateChannelModal", () => {
    useUIStore.getState().openCreateChannelModal();
    useUIStore.getState().closeCreateChannelModal();
    expect(useUIStore.getState().isCreateChannelModalOpen).toBe(false);
  });

  it("модалки независимы: открытие одной не влияет на другую", () => {
    useUIStore.getState().openCreateServerModal();
    expect(useUIStore.getState().isCreateServerModalOpen).toBe(true);
    expect(useUIStore.getState().isCreateChannelModalOpen).toBe(false);

    useUIStore.getState().openCreateChannelModal();
    expect(useUIStore.getState().isCreateServerModalOpen).toBe(true);
    expect(useUIStore.getState().isCreateChannelModalOpen).toBe(true);
  });

  it("закрытие одной модалки не влияет на другую", () => {
    useUIStore.getState().openCreateServerModal();
    useUIStore.getState().openCreateChannelModal();

    useUIStore.getState().closeCreateServerModal();
    expect(useUIStore.getState().isCreateServerModalOpen).toBe(false);
    expect(useUIStore.getState().isCreateChannelModalOpen).toBe(true);
  });
});
