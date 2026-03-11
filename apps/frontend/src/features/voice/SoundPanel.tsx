/**
 * Sound Panel — панель звуковых эффектов в голосовом канале
 *
 * Встроенная панель с кнопками звуков. При нажатии:
 * 1. Звук воспроизводится локально (через speakers)
 * 2. Звук транслируется через LiveKit всем участникам голосового канала
 *
 * Техническая реализация:
 * - Web Audio API для синтеза звуков
 * - AudioContext.destination для локального воспроизведения
 * - MediaStreamDestination -> LocalAudioTrack -> room.publishTrack() для LiveKit
 *
 * @module features/voice/SoundPanel
 */

import { useState, useRef, useCallback } from "react";
import { useRoomContext } from "@livekit/components-react";
import { LocalAudioTrack } from "livekit-client";
import { Music } from "lucide-react";
import { SOUNDS, type SoundDef } from "./sounds";

/**
 * Панель звуковых эффектов.
 *
 * Рендерится внутри VoiceRoomView (при подключенном соединении).
 * Требует LiveKitRoom контекст для доступа к room.
 */
export function SoundPanel() {
  const room = useRoomContext();
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const publishedTrackRef = useRef<LocalAudioTrack | null>(null);

  /** Lazy-создание AudioContext (нужен user gesture) */
  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  /**
   * Воспроизведение звука: локально + через LiveKit.
   *
   * 1. Создаём MediaStreamDestination для LiveKit
   * 2. Маршрутизируем звук на оба выхода (speakers + destination)
   * 3. Публикуем destination.stream как дополнительный аудио-трек
   * 4. По окончании звука — unpublish трек
   */
  const playSound = useCallback(
    async (sound: SoundDef) => {
      if (playingId) return; // Уже играет

      setPlayingId(sound.id);
      const ctx = getAudioContext();

      /** Создаём merger для маршрутизации на оба выхода */
      const streamDest = ctx.createMediaStreamDestination();

      /** Merger: звук идёт на speakers и на streamDest одновременно */
      const localGain = ctx.createGain();
      const remoteGain = ctx.createGain();
      localGain.gain.value = 1.0;
      remoteGain.gain.value = 1.0;
      localGain.connect(ctx.destination); // -> speakers
      remoteGain.connect(streamDest); // -> LiveKit

      /** Splitter node: connect sound to both gains */
      const splitter = ctx.createGain();
      splitter.gain.value = 1.0;
      splitter.connect(localGain);
      splitter.connect(remoteGain);

      /** Воспроизводим звук через splitter */
      sound.play(ctx, splitter);

      /** Публикуем stream в LiveKit */
      try {
        const audioTrack = streamDest.stream.getAudioTracks()[0];
        if (audioTrack) {
          const localTrack = new LocalAudioTrack(audioTrack, undefined, false);
          await room.localParticipant.publishTrack(localTrack, {
            name: `soundboard-${sound.id}`,
          });
          publishedTrackRef.current = localTrack;

          /** Unpublish после окончания звука */
          setTimeout(async () => {
            try {
              await room.localParticipant.unpublishTrack(localTrack);
              localTrack.stop();
            } catch {
              /* ignore */
            }
            publishedTrackRef.current = null;
            setPlayingId(null);
          }, sound.duration * 1000 + 200);
        }
      } catch {
        setPlayingId(null);
      }
    },
    [playingId, getAudioContext, room]
  );

  return (
    <div
      style={{
        borderTop: "1px solid rgba(255, 255, 255, 0.06)",
        backgroundColor: "rgba(0, 0, 0, 0.1)",
      }}
    >
      {/* Заголовок-кнопка раскрытия */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "10px 16px",
          border: "none",
          background: "transparent",
          cursor: "pointer",
          color: "var(--color-muted-foreground)",
          fontSize: "13px",
          fontWeight: 500,
          transition: "color 0.15s ease",
        }}
      >
        <Music style={{ width: "16px", height: "16px" }} />
        <span>Sound Panel</span>
        <span
          style={{
            marginLeft: "auto",
            fontSize: "11px",
            transition: "transform 0.2s ease",
            transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
          }}
        >
          ▲
        </span>
      </button>

      {/* Сетка кнопок звуков */}
      {isExpanded && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "6px",
            padding: "0 12px 12px",
            animation: "soundPanelFadeIn 0.2s ease-out",
          }}
        >
          {SOUNDS.map((sound) => {
            const isPlaying = playingId === sound.id;
            const isDisabled = playingId !== null && !isPlaying;

            return (
              <button
                key={sound.id}
                onClick={() => playSound(sound)}
                disabled={isDisabled}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "4px",
                  padding: "8px 4px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: isPlaying
                    ? "rgba(225, 29, 143, 0.2)"
                    : "rgba(255, 255, 255, 0.04)",
                  cursor: isDisabled ? "not-allowed" : "pointer",
                  transition: "all 0.15s ease",
                  opacity: isDisabled ? 0.4 : 1,
                  color: isPlaying
                    ? "var(--color-primary)"
                    : "var(--color-muted-foreground)",
                }}
                title={sound.label}
              >
                <span style={{ fontSize: "20px", lineHeight: 1 }}>
                  {sound.emoji}
                </span>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 500,
                    maxWidth: "100%",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {sound.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <style>{`
        @keyframes soundPanelFadeIn {
          from { opacity: 0; max-height: 0; }
          to { opacity: 1; max-height: 300px; }
        }
      `}</style>
    </div>
  );
}
