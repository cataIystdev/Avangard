/**
 * Основная зона контента голосового канала
 *
 * Заменяет заглушку "в разработке" в MainContent для каналов типа VOICE.
 * Отображает заголовок канала, сетку участников и панель управления.
 *
 * Если пользователь ещё не подключен к этому голосовому каналу,
 * показывает приглашение подключиться с кнопкой.
 *
 * Layout (подключен):
 * - Header (48px, shrink-0)
 * - Main area (flex-1): ScreenShareView или ParticipantGrid (центр)
 * - Bottom section (shrink-0, всегда внизу):
 *   - Compact ParticipantGrid (только при screen share)
 *   - Sound Panel
 *   - Control buttons
 *
 * @module features/voice/VoiceRoomView
 */

import { Volume2, Mic, MicOff, Headphones, HeadphoneOff, PhoneOff, Monitor, MonitorOff, EyeOff } from "lucide-react";
import { useVoiceStore } from "@/store/useVoiceStore";
import { useServerMembers } from "@/hooks/useServers";
import { ParticipantGrid } from "./ParticipantGrid";
import { ScreenShareView } from "./ScreenShareView";
import { FullscreenStream } from "./FullscreenStream";
import { SoundPanel } from "./SoundPanel";
import type { Channel } from "@/types";

/** Свойства компонента VoiceRoomView */
interface VoiceRoomViewProps {
  channel: Channel;
}

/**
 * Основная зона контента (стрим или участники).
 *
 * watchingStreamOf != null → ScreenShareView (плеер стрима)
 * watchingStreamOf == null → ParticipantGrid (сетка с overlay на стримерах)
 */
function MainContentArea({
  userMap,
  avatarMap,
}: {
  userMap: Map<string, string>;
  avatarMap: Map<string, string>;
}) {
  const watchingStreamOf = useVoiceStore((s) => s.watchingStreamOf);

  if (watchingStreamOf) {
    return <ScreenShareView userMap={userMap} />;
  }

  return <ParticipantGrid userMap={userMap} avatarMap={avatarMap} />;
}

/**
 * Compact полоска участников (при просмотре стрима).
 */
function CompactParticipants({
  userMap,
  avatarMap,
}: {
  userMap: Map<string, string>;
  avatarMap: Map<string, string>;
}) {
  const watchingStreamOf = useVoiceStore((s) => s.watchingStreamOf);

  if (!watchingStreamOf) return null;

  return <ParticipantGrid userMap={userMap} avatarMap={avatarMap} compact />;
}

/**
 * Основная зона голосового канала.
 *
 * Два режима:
 * 1. Не подключен -- приглашение с кнопкой "Подключиться"
 * 2. Подключен -- main area + bottom controls (всегда внизу)
 */
export function VoiceRoomView({ channel }: VoiceRoomViewProps) {
  const activeChannelId = useVoiceStore((s) => s.activeChannelId);
  const connectionState = useVoiceStore((s) => s.connectionState);
  const connect = useVoiceStore((s) => s.connect);
  const disconnect = useVoiceStore((s) => s.disconnect);
  const isMicMuted = useVoiceStore((s) => s.isMicMuted);
  const isDeafened = useVoiceStore((s) => s.isDeafened);
  const toggleMic = useVoiceStore((s) => s.toggleMic);
  const toggleDeafen = useVoiceStore((s) => s.toggleDeafen);
  const isScreenSharing = useVoiceStore((s) => s.isScreenSharing);
  const toggleScreenShare = useVoiceStore((s) => s.toggleScreenShare);
  const watchingStreamOf = useVoiceStore((s) => s.watchingStreamOf);
  const stopWatching = useVoiceStore((s) => s.stopWatching);
  const isFullscreenStream = useVoiceStore((s) => s.isFullscreenStream);

  const { data: members } = useServerMembers(channel.serverId);

  const userMap = new Map<string, string>();
  const avatarMap = new Map<string, string>();
  if (members) {
    for (const member of members) {
      userMap.set(member.userId, member.username);
      if (member.avatarUrl) {
        avatarMap.set(member.userId, member.avatarUrl);
      }
    }
  }

  const isConnectedHere = activeChannelId === channel.id;
  const isConnecting = connectionState === "connecting" && isConnectedHere;

  /** Режим 1: не подключен -- приглашение */
  if (!isConnectedHere) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#313338]">
        <div
          className="flex flex-col items-center animate-fade-in"
          style={{ gap: "20px" }}
        >
          <div
            style={{
              width: "72px",
              height: "72px",
              borderRadius: "20px",
              background: "rgba(225, 29, 143, 0.08)",
              border: "1px solid rgba(225, 29, 143, 0.15)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Volume2
              style={{ width: "32px", height: "32px", color: "rgba(225, 29, 143, 0.5)" }}
            />
          </div>

          <div style={{ textAlign: "center" }}>
            <h3
              style={{
                fontSize: "20px",
                fontWeight: 600,
                color: "var(--color-foreground)",
                opacity: 0.9,
              }}
            >
              {channel.name}
            </h3>
            <p
              style={{
                fontSize: "14px",
                color: "var(--color-muted-foreground)",
                marginTop: "6px",
              }}
            >
              {activeChannelId
                ? "Вы уже подключены к другому голосовому каналу"
                : "Нажмите, чтобы подключиться к голосовому каналу"}
            </p>
          </div>

          <button
            onClick={() => connect(channel.id, channel.name, channel.serverId)}
            disabled={isConnecting || !!activeChannelId}
            style={{
              padding: "10px 32px",
              borderRadius: "8px",
              backgroundColor: activeChannelId
                ? "rgba(255, 255, 255, 0.06)"
                : "var(--color-primary)",
              color: activeChannelId
                ? "var(--color-muted-foreground)"
                : "white",
              fontSize: "14px",
              fontWeight: 600,
              border: "none",
              cursor: activeChannelId ? "not-allowed" : "pointer",
              transition: "all 0.2s ease",
              opacity: activeChannelId ? 0.5 : 1,
            }}
          >
            {isConnecting ? "Подключение..." : "Подключиться"}
          </button>
        </div>
      </div>
    );
  }

  /** Режим 2: подключен */
  return (
    <div className="flex-1 flex flex-col bg-[#313338]">
      {/* Заголовок */}
      <div
        className="flex items-center border-b border-[#1e1f22] shrink-0"
        style={{ height: "48px", padding: "0 16px", gap: "8px" }}
      >
        <Volume2
          style={{ width: "20px", height: "20px", color: "var(--color-muted-foreground)", opacity: 0.65 }}
        />
        <h2
          style={{
            fontSize: "15px",
            fontWeight: 600,
            color: "var(--color-foreground)",
          }}
        >
          {channel.name}
        </h2>
        <div
          style={{
            marginLeft: "8px",
            padding: "2px 8px",
            borderRadius: "10px",
            backgroundColor: connectionState === "connected"
              ? "rgba(225, 29, 143, 0.15)"
              : "rgba(255, 255, 255, 0.06)",
            fontSize: "11px",
            fontWeight: 500,
            color: connectionState === "connected"
              ? "var(--color-primary)"
              : "var(--color-muted-foreground)",
          }}
        >
          {connectionState === "connected"
            ? "Подключено"
            : connectionState === "connecting"
              ? "Подключение..."
              : "Отключено"}
        </div>
      </div>

      {/* ===== Основная зона (flex-1) ===== */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          minHeight: 0,
        }}
      >
        {connectionState === "connected" ? (
          <MainContentArea userMap={userMap} avatarMap={avatarMap} />
        ) : (
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "12px",
            }}
          >
            <div
              className="animate-pulse"
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "50%",
                backgroundColor: "rgba(225, 29, 143, 0.15)",
              }}
            />
            <p style={{ fontSize: "14px", color: "var(--color-muted-foreground)" }}>
              Подключение к голосовому каналу...
            </p>
          </div>
        )}
      </div>

      {/* ===== Нижняя секция (shrink-0, всегда внизу) ===== */}

      {/* Compact полоска участников (только при screen share) */}
      {connectionState === "connected" && (
        <CompactParticipants userMap={userMap} avatarMap={avatarMap} />
      )}

      {/* Sound Panel */}
      {connectionState === "connected" && <SoundPanel />}

      {/* Панель управления */}
      <div
        className="shrink-0 border-t border-[#1e1f22]"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "8px",
          padding: "16px",
          backgroundColor: "rgba(0, 0, 0, 0.15)",
        }}
      >
        {/* Мут микрофона */}
        <button
          onClick={toggleMic}
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            backgroundColor: isMicMuted
              ? "rgba(237, 66, 69, 0.2)"
              : "rgba(255, 255, 255, 0.06)",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "all 0.2s ease",
            color: isMicMuted ? "#ed4245" : "var(--color-muted-foreground)",
          }}
          title={isMicMuted ? "Включить микрофон" : "Выключить микрофон"}
        >
          {isMicMuted ? (
            <MicOff style={{ width: "20px", height: "20px" }} />
          ) : (
            <Mic style={{ width: "20px", height: "20px" }} />
          )}
        </button>

        {/* Деафен */}
        <button
          onClick={toggleDeafen}
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            backgroundColor: isDeafened
              ? "rgba(237, 66, 69, 0.2)"
              : "rgba(255, 255, 255, 0.06)",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "all 0.2s ease",
            color: isDeafened ? "#ed4245" : "var(--color-muted-foreground)",
          }}
          title={isDeafened ? "Включить звук" : "Отключить звук"}
        >
          {isDeafened ? (
            <HeadphoneOff style={{ width: "20px", height: "20px" }} />
          ) : (
            <Headphones style={{ width: "20px", height: "20px" }} />
          )}
        </button>

        {/* Демонстрация экрана */}
        <button
          onClick={toggleScreenShare}
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            backgroundColor: isScreenSharing
              ? "rgba(225, 29, 143, 0.2)"
              : "rgba(255, 255, 255, 0.06)",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "all 0.2s ease",
            color: isScreenSharing ? "var(--color-primary)" : "var(--color-muted-foreground)",
          }}
          title={isScreenSharing ? "Остановить демонстрацию" : "Демонстрация экрана"}
        >
          {isScreenSharing ? (
            <MonitorOff style={{ width: "20px", height: "20px" }} />
          ) : (
            <Monitor style={{ width: "20px", height: "20px" }} />
          )}
        </button>

        {/* Перестать смотреть стрим */}
        {watchingStreamOf && (
          <button
            onClick={stopWatching}
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "50%",
              backgroundColor: "rgba(237, 66, 69, 0.2)",
              border: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transition: "all 0.2s ease",
              color: "#ed4245",
            }}
            title="Перестать смотреть"
          >
            <EyeOff style={{ width: "20px", height: "20px" }} />
          </button>
        )}

        {/* Отключиться */}
        <button
          onClick={disconnect}
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            backgroundColor: "rgba(237, 66, 69, 0.2)",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "all 0.2s ease",
            color: "#ed4245",
          }}
          title="Отключиться"
        >
          <PhoneOff style={{ width: "20px", height: "20px" }} />
        </button>
      </div>

      {/* Fullscreen stream overlay */}
      {isFullscreenStream && connectionState === "connected" && (
        <FullscreenStream userMap={userMap} avatarMap={avatarMap} />
      )}
    </div>
  );
}
