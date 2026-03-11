/**
 * Zustand-стор для управления UI-состоянием
 *
 * Управляет видимостью модальных окон и другими
 * элементами интерфейса, не связанными с бизнес-данными.
 *
 * @module store/useUIStore
 */

import { create } from "zustand";

/** Интерфейс состояния UI стора */
interface UIState {
  /** Открыто ли модальное окно создания сервера */
  isCreateServerModalOpen: boolean;
  /** Открыто ли модальное окно создания канала */
  isCreateChannelModalOpen: boolean;
  /** Открыто ли модальное окно создания категории */
  isCreateCategoryModalOpen: boolean;
  /** Открыто ли модальное окно invite-ссылки */
  isInviteModalOpen: boolean;
  /** Открыто ли модальное окно настроек профиля */
  isSettingsModalOpen: boolean;
  /** Открыта ли поисковая палитра (Ctrl+K) */
  isSearchPaletteOpen: boolean;
  /** Открыто ли модальное окно настроек сервера */
  isServerSettingsOpen: boolean;
  /** Открыто ли модальное окно настроек канала */
  isChannelSettingsOpen: boolean;
  /** ID канала для настроек */
  channelSettingsId: string | null;
  /** Открыто ли модальное окно настроек категории */
  isCategorySettingsOpen: boolean;
  /** ID категории для настроек */
  categorySettingsId: string | null;
  /** ID сообщения для подсветки и скролла (из поиска) */
  highlightedMessageId: string | null;

  openCreateServerModal: () => void;
  closeCreateServerModal: () => void;
  openCreateChannelModal: () => void;
  closeCreateChannelModal: () => void;
  openCreateCategoryModal: () => void;
  closeCreateCategoryModal: () => void;
  openInviteModal: () => void;
  closeInviteModal: () => void;
  openSettingsModal: () => void;
  closeSettingsModal: () => void;
  openSearchPalette: () => void;
  closeSearchPalette: () => void;
  toggleSearchPalette: () => void;
  openServerSettings: () => void;
  closeServerSettings: () => void;
  openChannelSettings: (channelId: string) => void;
  closeChannelSettings: () => void;
  openCategorySettings: (categoryId: string) => void;
  closeCategorySettings: () => void;
  setHighlightedMessageId: (id: string) => void;
  clearHighlightedMessageId: () => void;
}

/**
 * Стор для управления состоянием интерфейса.
 */
export const useUIStore = create<UIState>((set) => ({
  isCreateServerModalOpen: false,
  isCreateChannelModalOpen: false,
  isCreateCategoryModalOpen: false,
  isInviteModalOpen: false,
  isSettingsModalOpen: false,
  isSearchPaletteOpen: false,
  isServerSettingsOpen: false,
  isChannelSettingsOpen: false,
  channelSettingsId: null,
  isCategorySettingsOpen: false,
  categorySettingsId: null,
  highlightedMessageId: null,

  openCreateServerModal: () => set({ isCreateServerModalOpen: true }),
  closeCreateServerModal: () => set({ isCreateServerModalOpen: false }),

  openCreateChannelModal: () => set({ isCreateChannelModalOpen: true }),
  closeCreateChannelModal: () => set({ isCreateChannelModalOpen: false }),

  openCreateCategoryModal: () => set({ isCreateCategoryModalOpen: true }),
  closeCreateCategoryModal: () => set({ isCreateCategoryModalOpen: false }),

  openInviteModal: () => set({ isInviteModalOpen: true }),
  closeInviteModal: () => set({ isInviteModalOpen: false }),

  openSettingsModal: () => set({ isSettingsModalOpen: true }),
  closeSettingsModal: () => set({ isSettingsModalOpen: false }),

  openSearchPalette: () => set({ isSearchPaletteOpen: true }),
  closeSearchPalette: () => set({ isSearchPaletteOpen: false }),
  toggleSearchPalette: () => set((s) => ({ isSearchPaletteOpen: !s.isSearchPaletteOpen })),

  openServerSettings: () => set({ isServerSettingsOpen: true }),
  closeServerSettings: () => set({ isServerSettingsOpen: false }),

  openChannelSettings: (channelId) => set({ isChannelSettingsOpen: true, channelSettingsId: channelId }),
  closeChannelSettings: () => set({ isChannelSettingsOpen: false, channelSettingsId: null }),

  openCategorySettings: (categoryId) => set({ isCategorySettingsOpen: true, categorySettingsId: categoryId }),
  closeCategorySettings: () => set({ isCategorySettingsOpen: false, categorySettingsId: null }),

  setHighlightedMessageId: (id) => set({ highlightedMessageId: id }),
  clearHighlightedMessageId: () => set({ highlightedMessageId: null }),
}));

