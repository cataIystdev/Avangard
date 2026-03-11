/**
 * Карточка участника голосовой комнаты
 *
 * Отображает аватар, имя и статус микрофона одного участника.
 * При активной речи вокруг аватара появляется акцентное свечение.
 *
 * Если участник стримит экран — показывает затемнённый overlay
 * с кнопкой "Смотреть стрим" по центру.
 *
 * Два режима: обычный (80px аватар) и компактный (40px).
 *
 * @module features/voice/ParticipantTile
 */

import { useIsSpeaking } from "@livekit/components-react";
import { MicOff, Monitor } from "lucide-react";
import type { Participant } from "livekit-client";
import { Track } from "livekit-client";
import { useVoiceStore } from "@/store/useVoiceStore";

/** Свойства компонента ParticipantTile */
interface ParticipantTileProps {
  participant: Participant;
  userMap?: Map<string, string>;
  avatarMap?: Map<string, string>;
  compact?: boolean;
}

export function ParticipantTile({ participant, userMap, avatarMap, compact = false }: ParticipantTileProps) {
  const isSpeaking = useIsSpeaking(participant);
  const isMicEnabled = participant.isMicrophoneEnabled;
  const watchStream = useVoiceStore((s) => s.watchStream);
  const watchingStreamOf = useVoiceStore((s) => s.watchingStreamOf);

  /** Определяем, стримит ли этот участник (publication существует = стримит) */
  const screenPub = participant.getTrackPublication(Track.Source.ScreenShare);
  const isStreaming = screenPub != null;

  const userId = participant.identity;
  const displayName = userMap?.get(userId) || participant.name || userId.slice(0, 8);
  const avatarUrl = avatarMap?.get(userId);
  const initial = displayName.charAt(0).toUpperCase();

  const avatarSize = compact ? 40 : 80;
  const fontSize = compact ? 16 : 28;

  /** Рендер аватара */
  const renderAvatar = () => (
    avatarUrl ? (
      <img
        src={avatarUrl}
        alt={displayName}
        style={{
          width: `${avatarSize}px`,
          height: `${avatarSize}px`,
          borderRadius: "50%",
          objectFit: "cover",
        }}
      />
    ) : (
      <div
        style={{
          width: `${avatarSize}px`,
          height: `${avatarSize}px`,
          borderRadius: "50%",
          background: "linear-gradient(135deg, rgba(225, 29, 143, 0.3), rgba(225, 29, 143, 0.1))",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: `${fontSize}px`,
          fontWeight: 700,
          color: "var(--color-primary)",
          textTransform: "uppercase" as const,
        }}
      >
        {initial}
      </div>
    )
  );

  /** Рендер MicOff badge */
  const renderMicBadge = () => {
    if (isMicEnabled) return null;
    const badgeSize = compact ? 18 : 28;
    const iconSize = compact ? 10 : 14;
    const borderWidth = compact ? 2 : 3;
    return (
      <div
        style={{
          position: "absolute",
          bottom: compact ? "-1px" : "-2px",
          right: compact ? "-1px" : "-2px",
          width: `${badgeSize}px`,
          height: `${badgeSize}px`,
          borderRadius: "50%",
          backgroundColor: "#ed4245",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: `${borderWidth}px solid #313338`,
        }}
      >
        <MicOff style={{ width: `${iconSize}px`, height: `${iconSize}px`, color: "white" }} />
      </div>
    );
  };

  /** Компактный режим */
  if (compact) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "4px",
          padding: "6px 8px",
          borderRadius: "10px",
          flexShrink: 0,
          transition: "all 0.2s ease",
          position: "relative",
          cursor: isStreaming ? "pointer" : "default",
        }}
        onClick={isStreaming ? () => watchStream(userId) : undefined}
        title={isStreaming ? `Смотреть стрим ${displayName}` : undefined}
      >
        <div
          style={{
            position: "relative",
            width: `${avatarSize}px`,
            height: `${avatarSize}px`,
            borderRadius: "50%",
            boxShadow: isStreaming
              ? "0 0 0 2px var(--color-primary), 0 0 12px rgba(225, 29, 143, 0.4)"
              : isSpeaking
                ? "0 0 0 2px var(--color-primary), 0 0 12px rgba(225, 29, 143, 0.3)"
                : "0 0 0 2px transparent",
            transition: "box-shadow 0.2s ease",
          }}
        >
          {renderAvatar()}
          {renderMicBadge()}

          {/* Streaming indicator (compact) */}
          {isStreaming && (
            <div
              style={{
                position: "absolute",
                top: "-2px",
                left: "-2px",
                width: "16px",
                height: "16px",
                borderRadius: "50%",
                backgroundColor: "var(--color-primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "2px solid #313338",
              }}
            >
              <Monitor style={{ width: "8px", height: "8px", color: "white" }} />
            </div>
          )}
        </div>
        <span
          style={{
            fontSize: "11px",
            fontWeight: 500,
            color: isStreaming
              ? "var(--color-primary)"
              : isSpeaking
                ? "var(--color-foreground)"
                : "var(--color-muted-foreground)",
            maxWidth: "64px",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            transition: "color 0.2s ease",
          }}
        >
          {displayName}
        </span>
      </div>
    );
  }

  /** Обычный режим */
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "12px",
        padding: "20px 16px",
        borderRadius: "16px",
        backgroundColor: "rgba(255, 255, 255, 0.03)",
        border: "1px solid rgba(255, 255, 255, 0.06)",
        transition: "all 0.3s ease",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Аватар с индикацией речи */}
      <div
        style={{
          position: "relative",
          width: `${avatarSize}px`,
          height: `${avatarSize}px`,
          borderRadius: "50%",
          transition: "all 0.2s ease",
          boxShadow: isSpeaking
            ? "0 0 0 3px var(--color-primary), 0 0 20px rgba(225, 29, 143, 0.4)"
            : "0 0 0 3px transparent",
        }}
      >
        {renderAvatar()}
        {renderMicBadge()}
      </div>

      {/* Имя участника */}
      <span
        style={{
          fontSize: "13px",
          fontWeight: 500,
          color: isSpeaking ? "var(--color-foreground)" : "var(--color-muted-foreground)",
          textAlign: "center",
          maxWidth: "120px",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          transition: "color 0.2s ease",
        }}
      >
        {displayName}
      </span>

      {/* Streaming overlay — затемнение + кнопка "Смотреть стрим" */}
      {isStreaming && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "16px",
            backgroundColor: "rgba(0, 0, 0, 0.6)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            cursor: "pointer",
            transition: "background-color 0.2s ease",
          }}
          onClick={() => watchStream(userId)}
        >
          <Monitor
            style={{
              width: "24px",
              height: "24px",
              color: "var(--color-primary)",
            }}
          />
          <span
            style={{
              fontSize: "12px",
              fontWeight: 600,
              color: "white",
              textAlign: "center",
              padding: "0 8px",
            }}
          >
            {watchingStreamOf === userId ? "Смотрю" : "Смотреть стрим"}
          </span>
        </div>
      )}
    </div>
  );
}
