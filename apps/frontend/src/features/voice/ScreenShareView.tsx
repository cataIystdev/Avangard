/**
 * Отображение демонстрации экрана выбранного участника
 *
 * Показывает видео стрима ТОЛЬКО того участника, чей identity
 * совпадает с watchingStreamOf из стора.
 *
 * Если watchingStreamOf === null — ничего не рендерит.
 * Если выбранный участник перестал стримить — автоматически
 * вызывает stopWatching().
 *
 * Кнопка fullscreen в правом нижнем углу видео.
 *
 * @module features/voice/ScreenShareView
 */

import { useEffect, useRef, useMemo } from "react";
import { useParticipants } from "@livekit/components-react";
import { Track } from "livekit-client";
import { Monitor, Maximize2 } from "lucide-react";
import { useVoiceStore } from "@/store/useVoiceStore";

/** Свойства компонента ScreenShareView */
interface ScreenShareViewProps {
  userMap?: Map<string, string>;
}

export function ScreenShareView({ userMap }: ScreenShareViewProps) {
  const participants = useParticipants();
  const videoRef = useRef<HTMLVideoElement>(null);

  const watchingStreamOf = useVoiceStore((s) => s.watchingStreamOf);
  const stopWatching = useVoiceStore((s) => s.stopWatching);
  const toggleFullscreenStream = useVoiceStore((s) => s.toggleFullscreenStream);

  /** Поиск publication и трека выбранного участника */
  const { screenTrack, sharingParticipantName, hasPublication } = useMemo(() => {
    let track: MediaStreamTrack | null = null;
    let name = "";
    let pubExists = false;

    if (!watchingStreamOf) return { screenTrack: track, sharingParticipantName: name, hasPublication: pubExists };

    for (const participant of participants) {
      if (participant.identity === watchingStreamOf) {
        const publication = participant.getTrackPublication(Track.Source.ScreenShare);
        if (publication) {
          pubExists = true;
          name =
            userMap?.get(participant.identity) ||
            participant.name ||
            participant.identity.slice(0, 8);

          if (publication.track?.mediaStreamTrack) {
            track = publication.track.mediaStreamTrack;
          }
        }
        break;
      }
    }

    return { screenTrack: track, sharingParticipantName: name, hasPublication: pubExists };
  }, [participants, watchingStreamOf, userMap]);

  /** Привязка видео-трека к <video> элементу */
  useEffect(() => {
    const el = videoRef.current;
    if (el && screenTrack) {
      el.srcObject = new MediaStream([screenTrack]);
    }
    return () => {
      if (el) {
        el.srcObject = null;
      }
    };
  }, [screenTrack]);

  /** Участник перестал стримить (publication удалена) — автоматически перестаём смотреть */
  useEffect(() => {
    if (watchingStreamOf && !hasPublication) {
      // Даём время на подписку — не сносим сразу
      const timeout = setTimeout(() => {
        // Перепроверяем: если до сих пор нет publication — тогда стопим
        const current = useVoiceStore.getState().watchingStreamOf;
        if (current === watchingStreamOf) {
          stopWatching();
        }
      }, 2000);
      return () => clearTimeout(timeout);
    }
  }, [watchingStreamOf, hasPublication, stopWatching]);

  /** Не смотрим ничей стрим */
  if (!watchingStreamOf || !hasPublication) return null;

  return (
    <div
      style={{
        flexGrow: 1,
        height: 0,
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        padding: "12px",
        overflow: "hidden",
      }}
    >
      {/* Заголовок */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "6px 12px",
          borderRadius: "8px",
          backgroundColor: "rgba(225, 29, 143, 0.1)",
          width: "fit-content",
          flexShrink: 0,
        }}
      >
        <Monitor style={{ width: "14px", height: "14px", color: "var(--color-primary)" }} />
        <span
          style={{
            fontSize: "13px",
            fontWeight: 500,
            color: "var(--color-primary)",
          }}
        >
          {sharingParticipantName} демонстрирует экран
        </span>
      </div>

      {/* Видео с кнопкой fullscreen */}
      <div
        style={{
          flex: 1,
          borderRadius: "12px",
          overflow: "hidden",
          backgroundColor: "#000",
          border: "1px solid rgba(255, 255, 255, 0.06)",
          minHeight: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        {screenTrack ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            style={{
              maxWidth: "100%",
              maxHeight: "100%",
              objectFit: "contain",
            }}
          />
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <div
              className="animate-pulse"
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                backgroundColor: "rgba(225, 29, 143, 0.2)",
              }}
            />
            <span style={{ fontSize: "13px", color: "var(--color-muted-foreground)" }}>
              Загрузка стрима...
            </span>
          </div>
        )}

        {/* Кнопка fullscreen (правый нижний угол) */}
        <button
          onClick={toggleFullscreenStream}
          style={{
            position: "absolute",
            bottom: "12px",
            right: "12px",
            width: "36px",
            height: "36px",
            borderRadius: "8px",
            backgroundColor: "rgba(0, 0, 0, 0.6)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "all 0.15s ease",
            color: "rgba(255, 255, 255, 0.8)",
            backdropFilter: "blur(8px)",
          }}
          title="На весь экран"
        >
          <Maximize2 style={{ width: "16px", height: "16px" }} />
        </button>
      </div>
    </div>
  );
}
