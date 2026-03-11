/**
 * Zustand-стор управления голосовым соединением
 *
 * Централизованное глобальное состояние голосового чата:
 * - Подключение/отключение от голосовых каналов
 * - Хранение LiveKit-токена
 * - Управление микрофоном и звуком (мут/демут)
 * - Демонстрация экрана (screen sharing)
 * - Статус соединения (connecting / connected / disconnected)
 *
 * Стор живет на уровне приложения и не зависит от роутинга.
 * При переходе между каналами соединение сохраняется.
 *
 * @module store/useVoiceStore
 */

import { create } from "zustand";
import { joinVoiceChannel } from "@/api/voice.api";

/** Возможные состояния WebRTC-соединения */
export type VoiceConnectionState = "disconnected" | "connecting" | "connected";

/** Информация об участнике голосового канала (для sidebar) */
export interface VoiceParticipantInfo {
  identity: string;
  isMicEnabled: boolean;
  isScreenSharing: boolean;
  isDeafened: boolean;
}

/** Интерфейс состояния голосового стора */
interface VoiceState {
  /** UUID активного голосового канала (null если не подключен) */
  activeChannelId: string | null;
  /** Название активного голосового канала */
  activeChannelName: string | null;
  /** UUID сервера активного голосового канала */
  activeServerId: string | null;
  /** LiveKit JWT-токен для текущего соединения */
  token: string | null;
  /** Текущее состояние соединения */
  connectionState: VoiceConnectionState;
  /** Список участников голосового канала (синхронизируется из VoiceRoomController) */
  voiceParticipants: VoiceParticipantInfo[];
  /** Локальный мут микрофона */
  isMicMuted: boolean;
  /** Локальный деафен (отключение входящего звука) */
  isDeafened: boolean;
  /** Активна ли демонстрация экрана */
  isScreenSharing: boolean;
  /** Identity участника, чей стрим смотрим (null = не смотрим) */
  watchingStreamOf: string | null;
  /** Полноэкранный режим просмотра стрима */
  isFullscreenStream: boolean;
  /** Сообщение об ошибке подключения */
  error: string | null;

  /**
   * Подключение к голосовому каналу.
   * Запрашивает LiveKit-токен с бэкенда и сохраняет в state.
   * VoiceRoomLayer подхватывает token и рендерит LiveKitRoom.
   */
  connect: (channelId: string, channelName: string, serverId: string) => Promise<void>;

  /**
   * Отключение от голосового канала.
   * Сбрасывает все поля: token, channelId, connectionState.
   */
  disconnect: () => void;

  /** Обновление статуса соединения (вызывается из VoiceRoomLayer) */
  setConnectionState: (state: VoiceConnectionState) => void;

  /** Переключение мута микрофона */
  toggleMic: () => void;

  /** Переключение деафена */
  toggleDeafen: () => void;

  /** Переключение демонстрации экрана */
  toggleScreenShare: () => void;

  /** Начать смотреть стрим участника */
  watchStream: (participantIdentity: string) => void;

  /** Перестать смотреть стрим */
  stopWatching: () => void;

  /** Переключение fullscreen режима */
  toggleFullscreenStream: () => void;

  /** Обновление списка участников (из VoiceRoomController) */
  setVoiceParticipants: (participants: VoiceParticipantInfo[]) => void;
}

/**
 * Глобальный стор голосового соединения.
 *
 * Используется компонентами:
 * - VoiceRoomLayer -- подключение LiveKitRoom по наличию token
 * - ActiveVoicePanel -- отображение статуса и управление
 * - ChannelItem -- инициация подключения по клику
 * - ParticipantGrid -- отображение участников
 */
export const useVoiceStore = create<VoiceState>((set, get) => ({
  activeChannelId: null,
  activeChannelName: null,
  activeServerId: null,
  token: null,
  connectionState: "disconnected",
  voiceParticipants: [],
  isMicMuted: false,
  isDeafened: false,
  isScreenSharing: false,
  watchingStreamOf: null,
  isFullscreenStream: false,
  error: null,

  connect: async (channelId, channelName, serverId) => {
    /** Если уже подключены к этому каналу -- игнорируем */
    if (get().activeChannelId === channelId) return;

    /** Если подключены к другому каналу -- сначала отключаемся */
    if (get().activeChannelId) {
      get().disconnect();
    }

    set({
      activeChannelId: channelId,
      activeChannelName: channelName,
      activeServerId: serverId,
      connectionState: "connecting",
      error: null,
    });

    try {
      const token = await joinVoiceChannel(channelId);
      set({ token, connectionState: "connecting" });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Ошибка подключения";
      set({
        activeChannelId: null,
        activeChannelName: null,
        activeServerId: null,
        token: null,
        connectionState: "disconnected",
        error: message,
      });
    }
  },

  disconnect: () => {
    set({
      activeChannelId: null,
      activeChannelName: null,
      activeServerId: null,
      token: null,
      connectionState: "disconnected",
      isMicMuted: false,
      isDeafened: false,
      isScreenSharing: false,
      watchingStreamOf: null,
      isFullscreenStream: false,
      voiceParticipants: [],
      error: null,
    });
  },

  setConnectionState: (state) => {
    set({ connectionState: state });
  },

  toggleMic: () => {
    set((s) => ({ isMicMuted: !s.isMicMuted }));
  },

  toggleDeafen: () => {
    set((s) => ({ isDeafened: !s.isDeafened }));
  },

  toggleScreenShare: () => {
    set((s) => ({ isScreenSharing: !s.isScreenSharing }));
  },

  watchStream: (participantIdentity) => {
    set({ watchingStreamOf: participantIdentity });
  },

  stopWatching: () => {
    set({ watchingStreamOf: null, isFullscreenStream: false });
  },

  toggleFullscreenStream: () => {
    set((s) => ({ isFullscreenStream: !s.isFullscreenStream }));
  },

  setVoiceParticipants: (participants) => {
    set({ voiceParticipants: participants });
  },
}));
