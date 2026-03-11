/**
 * Полноэкранный overlay для просмотра стрима
 *
 * Рендерится поверх всего сайта (position: fixed, z-index: 9999).
 * Показывает видео стрима на весь экран с overlay панелью управления
 * внизу (участники, sound panel, кнопки).
 *
 * Требует LiveKitRoom контекст (рендерится внутри VoiceRoomLayer).
 *
 * @module features/voice/FullscreenStream
 */

import { useEffect, useRef, useState } from "react";
import { useParticipants, useRoomContext } from "@livekit/components-react";
import { Track, LocalAudioTrack } from "livekit-client";
import {
  Minimize2, Mic, MicOff, Headphones, HeadphoneOff,
  Monitor, MonitorOff, PhoneOff, EyeOff,
} from "lucide-react";
import { useVoiceStore } from "@/store/useVoiceStore";
import { SOUNDS, type SoundDef } from "./sounds";

interface FullscreenStreamProps {
  userMap: Map<string, string>;
  avatarMap: Map<string, string>;
}

export function FullscreenStream({ userMap, avatarMap }: FullscreenStreamProps) {
  const participants = useParticipants();
  const room = useRoomContext();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showControls, setShowControls] = useState(true);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetHideTimer = () => {
    setShowControls(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setShowControls(false), 3000);
  };

  const watchingStreamOf = useVoiceStore((s) => s.watchingStreamOf);
  const toggleFullscreenStream = useVoiceStore((s) => s.toggleFullscreenStream);
  const stopWatching = useVoiceStore((s) => s.stopWatching);
  const isMicMuted = useVoiceStore((s) => s.isMicMuted);
  const isDeafened = useVoiceStore((s) => s.isDeafened);
  const isScreenSharing = useVoiceStore((s) => s.isScreenSharing);
  const toggleMic = useVoiceStore((s) => s.toggleMic);
  const toggleDeafen = useVoiceStore((s) => s.toggleDeafen);
  const toggleScreenShare = useVoiceStore((s) => s.toggleScreenShare);
  const disconnect = useVoiceStore((s) => s.disconnect);

  /** Поиск трека текущего стрима */
  let screenTrack: MediaStreamTrack | null = null;
  let sharingName = "";

  for (const p of participants) {
    if (p.identity === watchingStreamOf) {
      const pub = p.getTrackPublication(Track.Source.ScreenShare);
      if (pub?.track?.mediaStreamTrack) {
        screenTrack = pub.track.mediaStreamTrack;
        sharingName = userMap.get(p.identity) || p.name || p.identity.slice(0, 8);
      }
      break;
    }
  }

  /** Привязка видео */
  useEffect(() => {
    const el = videoRef.current;
    if (el && screenTrack) {
      el.srcObject = new MediaStream([screenTrack]);
    }
    return () => {
      if (el) el.srcObject = null;
    };
  }, [screenTrack]);

  useEffect(() => {
    hideTimerRef.current = setTimeout(() => setShowControls(false), 3000);
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  /** ESC закрывает fullscreen */
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") toggleFullscreenStream();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [toggleFullscreenStream]);

  /** Sound panel: mini version for fullscreen */
  const [playingSoundId, setPlayingSoundId] = useState<string | null>(null);
  const [showSoundPanel, setShowSoundPanel] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getAudioCtx = () => {
    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current.state === "suspended") audioCtxRef.current.resume();
    return audioCtxRef.current;
  };

  const playSound = async (sound: SoundDef) => {
    if (playingSoundId) return;
    setPlayingSoundId(sound.id);
    const ctx = getAudioCtx();
    const streamDest = ctx.createMediaStreamDestination();
    const localGain = ctx.createGain();
    const remoteGain = ctx.createGain();
    localGain.connect(ctx.destination);
    remoteGain.connect(streamDest);
    const splitter = ctx.createGain();
    splitter.connect(localGain);
    splitter.connect(remoteGain);
    sound.play(ctx, splitter);
    try {
      const audioTrack = streamDest.stream.getAudioTracks()[0];
      if (audioTrack) {
        const localTrack = new LocalAudioTrack(audioTrack, undefined, false);
        await room.localParticipant.publishTrack(localTrack, { name: `sb-${sound.id}` });
        setTimeout(async () => {
          try {
            await room.localParticipant.unpublishTrack(localTrack);
            localTrack.stop();
          } catch { /* ignore */ }
          setPlayingSoundId(null);
        }, sound.duration * 1000 + 200);
      }
    } catch {
      setPlayingSoundId(null);
    }
  };

  if (!screenTrack) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        backgroundColor: "#000",
        display: "flex",
        flexDirection: "column",
        cursor: showControls ? "default" : "none",
      }}
      onMouseMove={resetHideTimer}
      onClick={resetHideTimer}
    >
      {/* Видео на весь экран */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", minHeight: 0 }}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
        />
      </div>

      {/* Overlay: заголовок сверху */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          padding: "12px 16px",
          background: "linear-gradient(to bottom, rgba(0,0,0,0.7) 0%, transparent 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          opacity: showControls ? 1 : 0,
          transition: "opacity 0.3s ease",
          pointerEvents: showControls ? "auto" : "none",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Monitor style={{ width: "16px", height: "16px", color: "var(--color-primary)" }} />
          <span style={{ fontSize: "14px", fontWeight: 600, color: "white" }}>
            {sharingName} демонстрирует экран
          </span>
        </div>
        <button
          onClick={toggleFullscreenStream}
          style={{
            width: "32px", height: "32px", borderRadius: "8px",
            backgroundColor: "rgba(255,255,255,0.1)", border: "none",
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer", color: "white",
          }}
          title="Свернуть (Esc)"
        >
          <Minimize2 style={{ width: "16px", height: "16px" }} />
        </button>
      </div>

      {/* Overlay: панель снизу */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          background: "linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 100%)",
          padding: "40px 16px 16px",
          opacity: showControls ? 1 : 0,
          transition: "opacity 0.3s ease",
          pointerEvents: showControls ? "auto" : "none",
        }}
      >
        {/* Участники (горизонтальная полоска) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            overflowX: "auto",
            padding: "4px 0 12px",
          }}
        >
          {participants.map((p) => {
            const name = userMap.get(p.identity) || p.name || p.identity.slice(0, 8);
            const avatar = avatarMap.get(p.identity);
            const pStreaming = p.getTrackPublication(Track.Source.ScreenShare) != null;
            return (
              <div
                key={p.identity}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "4px",
                  flexShrink: 0,
                  cursor: pStreaming ? "pointer" : "default",
                  opacity: pStreaming && p.identity !== watchingStreamOf ? 0.7 : 1,
                }}
                onClick={pStreaming ? () => useVoiceStore.getState().watchStream(p.identity) : undefined}
                title={pStreaming ? `Смотреть стрим ${name}` : name}
              >
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "50%",
                    border: p.identity === watchingStreamOf
                      ? "2px solid var(--color-primary)"
                      : pStreaming
                        ? "2px solid rgba(225, 29, 143, 0.4)"
                        : "2px solid transparent",
                    overflow: "hidden",
                  }}
                >
                  {avatar ? (
                    <img src={avatar} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    <div
                      style={{
                        width: "100%", height: "100%", borderRadius: "50%",
                        background: "rgba(225,29,143,0.2)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: "14px", fontWeight: 700, color: "var(--color-primary)",
                      }}
                    >
                      {name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.7)", maxWidth: "48px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {name}
                </span>
              </div>
            );
          })}
        </div>

        {/* Sound panel mini */}
        {showSoundPanel && (
          <div style={{ display: "flex", gap: "6px", padding: "0 0 12px", overflowX: "auto" }}>
            {SOUNDS.map((s) => (
              <button
                key={s.id}
                onClick={() => playSound(s)}
                disabled={playingSoundId !== null && playingSoundId !== s.id}
                style={{
                  padding: "6px 10px", borderRadius: "8px", border: "none",
                  backgroundColor: playingSoundId === s.id ? "rgba(225,29,143,0.3)" : "rgba(255,255,255,0.08)",
                  color: playingSoundId === s.id ? "var(--color-primary)" : "rgba(255,255,255,0.7)",
                  fontSize: "12px", cursor: playingSoundId && playingSoundId !== s.id ? "not-allowed" : "pointer",
                  flexShrink: 0, display: "flex", alignItems: "center", gap: "4px",
                  opacity: playingSoundId && playingSoundId !== s.id ? 0.4 : 1,
                }}
              >
                <span>{s.emoji}</span>
                <span>{s.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Кнопки управления */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
          {/* Sound Panel toggle */}
          <CtrlBtn
            onClick={() => setShowSoundPanel(!showSoundPanel)}
            active={showSoundPanel}
            title="Sound Panel"
          >
            🎵
          </CtrlBtn>

          <CtrlBtn onClick={toggleMic} active={isMicMuted} danger={isMicMuted} title={isMicMuted ? "Включить микрофон" : "Выключить микрофон"}>
            {isMicMuted ? <MicOff size={18} /> : <Mic size={18} />}
          </CtrlBtn>

          <CtrlBtn onClick={toggleDeafen} active={isDeafened} danger={isDeafened} title={isDeafened ? "Включить звук" : "Отключить звук"}>
            {isDeafened ? <HeadphoneOff size={18} /> : <Headphones size={18} />}
          </CtrlBtn>

          <CtrlBtn onClick={toggleScreenShare} active={isScreenSharing} title={isScreenSharing ? "Остановить демонстрацию" : "Демонстрация экрана"}>
            {isScreenSharing ? <MonitorOff size={18} /> : <Monitor size={18} />}
          </CtrlBtn>

          <CtrlBtn onClick={() => { stopWatching(); }} title="Перестать смотреть">
            <EyeOff size={18} />
          </CtrlBtn>

          <CtrlBtn onClick={disconnect} danger title="Отключиться">
            <PhoneOff size={18} />
          </CtrlBtn>
        </div>
      </div>
    </div>
  );
}

/** Кнопка управления для overlay */
function CtrlBtn({
  onClick,
  children,
  active,
  danger,
  title,
}: {
  onClick: () => void;
  children: React.ReactNode;
  active?: boolean;
  danger?: boolean;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        width: "44px",
        height: "44px",
        borderRadius: "50%",
        backgroundColor: danger
          ? "rgba(237, 66, 69, 0.25)"
          : active
            ? "rgba(225, 29, 143, 0.25)"
            : "rgba(255, 255, 255, 0.1)",
        border: "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        transition: "all 0.15s ease",
        color: danger ? "#ed4245" : active ? "var(--color-primary)" : "rgba(255, 255, 255, 0.8)",
        fontSize: "16px",
      }}
    >
      {children}
    </button>
  );
}
