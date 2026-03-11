/**
 * Глобальная обертка LiveKit соединения
 *
 * Рендерится в AppLayout как обертка вокруг MainContent.
 * Обеспечивает два режима:
 *
 * 1. Нет активного соединения: рендерит children напрямую
 * 2. Есть token + activeChannelId: оборачивает children в LiveKitRoom,
 *    предоставляя React-контекст для LiveKit хуков (useParticipants,
 *    useIsSpeaking, useLocalParticipant) во всех дочерних компонентах.
 *
 * Такая архитектура позволяет:
 * - VoiceRoomView (внутри MainContent) использовать LiveKit хуки
 * - Сохранять WebRTC-соединение при переключении каналов
 * - VoiceRoomController синхронизирует LiveKit SDK <-> Zustand
 *
 * @module features/voice/VoiceRoomLayer
 */

import type { ReactNode } from "react";
import { LiveKitRoom, RoomAudioRenderer } from "@livekit/components-react";
import "@livekit/components-styles";
import { useVoiceStore } from "@/store/useVoiceStore";
import { VoiceRoomController } from "./VoiceRoomController";

/** URL LiveKit сервера из переменных окружения */
const LIVEKIT_URL = import.meta.env.VITE_LIVEKIT_URL as string;

/** Свойства компонента VoiceRoomLayer */
interface VoiceRoomLayerProps {
  /** Дочерние компоненты (MainContent) */
  children: ReactNode;
}

/**
 * Глобальный слой LiveKit-соединения.
 *
 * При активном соединении оборачивает children в LiveKitRoom,
 * предоставляя контекст для хуков useParticipants, useIsSpeaking и др.
 * При отсутствии соединения рендерит children напрямую.
 */
export function VoiceRoomLayer({ children }: VoiceRoomLayerProps) {
  const token = useVoiceStore((s) => s.token);
  const activeChannelId = useVoiceStore((s) => s.activeChannelId);

  /** Нет активного соединения -- рендерим children без обертки */
  if (!token || !activeChannelId) {
    return <>{children}</>;
  }

  /** Активное соединение -- оборачиваем в LiveKitRoom */
  return (
    <LiveKitRoom
      token={token}
      serverUrl={LIVEKIT_URL}
      connect={true}
      audio={true}
      video={false}
      style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}
    >
      <VoiceRoomController />
      <RoomAudioRenderer />
      {children}
    </LiveKitRoom>
  );
}
