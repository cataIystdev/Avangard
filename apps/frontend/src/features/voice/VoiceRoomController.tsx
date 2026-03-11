import { useEffect, useRef } from "react";
import { useRoomContext, useConnectionState, useParticipants } from "@livekit/components-react";
import { ConnectionState, Track } from "livekit-client";
import { useVoiceStore } from "@/store/useVoiceStore";
import type { VoiceParticipantInfo } from "@/store/useVoiceStore";

/**
 * Контроллер синхронизации LiveKit <-> Zustand.
 *
 * Должен рендериться строго внутри LiveKitRoom.
 * Компонент невидим -- не имеет собственного JSX.
 */
export function VoiceRoomController() {
  const room = useRoomContext();
  const connectionState = useConnectionState();
  const participants = useParticipants();
  const setConnectionState = useVoiceStore((s) => s.setConnectionState);
  const setVoiceParticipants = useVoiceStore((s) => s.setVoiceParticipants);
  const isMicMuted = useVoiceStore((s) => s.isMicMuted);
  const isDeafened = useVoiceStore((s) => s.isDeafened);
  const isScreenSharing = useVoiceStore((s) => s.isScreenSharing);
  const prevMicMuted = useRef(isMicMuted);
  const prevDeafened = useRef(isDeafened);
  const prevScreenSharing = useRef(isScreenSharing);

  /**
   * Синхронизация статуса соединения LiveKit -> Zustand.
   */
  useEffect(() => {
    switch (connectionState) {
      case ConnectionState.Connected:
        setConnectionState("connected");
        break;
      case ConnectionState.Connecting:
      case ConnectionState.Reconnecting:
        setConnectionState("connecting");
        break;
      case ConnectionState.Disconnected:
        setConnectionState("disconnected");
        break;
    }
  }, [connectionState, setConnectionState]);

  /**
   * Синхронизация списка участников LiveKit -> Zustand store.
   * Позволяет компонентам вне LiveKitRoom (ChannelSidebar) читать участников.
   */
  useEffect(() => {
    const infos: VoiceParticipantInfo[] = participants.map((p) => {
      let isDeafened = false;
      try {
        if (p.metadata) {
          const meta = JSON.parse(p.metadata);
          isDeafened = meta.deafened === true;
        }
      } catch { /* ignore */ }

      return {
        identity: p.identity,
        isMicEnabled: p.isMicrophoneEnabled ?? true,
        isScreenSharing: p.getTrackPublication(Track.Source.ScreenShare) != null,
        isDeafened,
      };
    });
    setVoiceParticipants(infos);
  }, [participants, setVoiceParticipants]);

  /**
   * Управление микрофоном: синхронизация Zustand -> LiveKit.
   */
  useEffect(() => {
    if (prevMicMuted.current !== isMicMuted) {
      prevMicMuted.current = isMicMuted;
      room.localParticipant.setMicrophoneEnabled(!isMicMuted).catch(() => {});
    }
  }, [isMicMuted, room]);

  /**
   * Управление деафеном: отключение/включение входящего аудио.
   */
  useEffect(() => {
    if (prevDeafened.current !== isDeafened) {
      prevDeafened.current = isDeafened;

      /** Broadcast deafen status via participant metadata */
      room.localParticipant
        .setMetadata(JSON.stringify({ deafened: isDeafened }))
        .catch(() => {});

      for (const participant of room.remoteParticipants.values()) {
        for (const publication of participant.audioTrackPublications.values()) {
          publication.setSubscribed(!isDeafened);
        }
      }
    }
  }, [isDeafened, room]);

  /**
   * Управление демонстрацией экрана: Zustand -> LiveKit.
   */
  useEffect(() => {
    if (prevScreenSharing.current !== isScreenSharing) {
      prevScreenSharing.current = isScreenSharing;
      room.localParticipant
        .setScreenShareEnabled(isScreenSharing)
        .catch(() => {
          prevScreenSharing.current = false;
          useVoiceStore.setState({ isScreenSharing: false });
        });
    }
  }, [isScreenSharing, room]);

  /** Невидимый компонент */
  return null;
}
