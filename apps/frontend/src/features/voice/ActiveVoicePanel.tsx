/**
 * Панель активного голосового соединения
 *
 * Отображается в ChannelSidebar над UserPanel при наличии
 * активного подключения к голосовому каналу.
 *
 * Содержит:
 * - Статус подключения (акцентным цветом)
 * - Название текущего голосового канала
 * - Кнопки управления: мут микрофона, деафен, отключение
 *
 * Панель появляется/скрывается с плавной анимацией.
 * Позволяет управлять голосовым чатом из любого места,
 * даже находясь в текстовом канале.
 *
 * @module features/voice/ActiveVoicePanel
 */

import { Mic, MicOff, Headphones, HeadphoneOff, PhoneOff } from "lucide-react";
import { useVoiceStore } from "@/store/useVoiceStore";

/**
 * Компактная панель управления голосовым соединением.
 *
 * Рендерится условно: только при activeChannelId !== null.
 * Располагается над UserPanel в ChannelSidebar.
 */
export function ActiveVoicePanel() {
  const activeChannelId = useVoiceStore((s) => s.activeChannelId);
  const activeChannelName = useVoiceStore((s) => s.activeChannelName);
  const connectionState = useVoiceStore((s) => s.connectionState);
  const isMicMuted = useVoiceStore((s) => s.isMicMuted);
  const isDeafened = useVoiceStore((s) => s.isDeafened);
  const toggleMic = useVoiceStore((s) => s.toggleMic);
  const toggleDeafen = useVoiceStore((s) => s.toggleDeafen);
  const disconnect = useVoiceStore((s) => s.disconnect);

  /** Не рендерить если нет активного соединения */
  if (!activeChannelId) return null;

  return (
    <div
      style={{
        backgroundColor: "#1a1b1e",
        borderTop: "1px solid #1e1f22",
        padding: "12px 12px 10px",
        animation: "voicePanelSlideIn 0.25s ease-out",
      }}
    >
      {/* Статус и название канала */}
      <div style={{ marginBottom: "8px" }}>
        <p
          style={{
            fontSize: "12px",
            fontWeight: 600,
            color: "var(--color-primary)",
            letterSpacing: "0.02em",
          }}
        >
          {connectionState === "connected"
            ? "Голосовой канал"
            : connectionState === "connecting"
              ? "Подключение..."
              : "Отключено"}
        </p>
        <p
          style={{
            fontSize: "13px",
            fontWeight: 500,
            color: "var(--color-foreground)",
            marginTop: "2px",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {activeChannelName}
        </p>
      </div>

      {/* Кнопки управления */}
      <div style={{ display: "flex", gap: "4px" }}>
        {/* Мут микрофона */}
        <button
          onClick={toggleMic}
          style={{
            flex: 1,
            height: "32px",
            borderRadius: "6px",
            backgroundColor: isMicMuted
              ? "rgba(237, 66, 69, 0.15)"
              : "rgba(255, 255, 255, 0.06)",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "all 0.15s ease",
            color: isMicMuted ? "#ed4245" : "var(--color-muted-foreground)",
          }}
          title={isMicMuted ? "Включить микрофон" : "Выключить микрофон"}
        >
          {isMicMuted ? (
            <MicOff style={{ width: "16px", height: "16px" }} />
          ) : (
            <Mic style={{ width: "16px", height: "16px" }} />
          )}
        </button>

        {/* Деафен */}
        <button
          onClick={toggleDeafen}
          style={{
            flex: 1,
            height: "32px",
            borderRadius: "6px",
            backgroundColor: isDeafened
              ? "rgba(237, 66, 69, 0.15)"
              : "rgba(255, 255, 255, 0.06)",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "all 0.15s ease",
            color: isDeafened ? "#ed4245" : "var(--color-muted-foreground)",
          }}
          title={isDeafened ? "Включить звук" : "Отключить звук"}
        >
          {isDeafened ? (
            <HeadphoneOff style={{ width: "16px", height: "16px" }} />
          ) : (
            <Headphones style={{ width: "16px", height: "16px" }} />
          )}
        </button>

        {/* Отключиться */}
        <button
          onClick={disconnect}
          style={{
            flex: 1,
            height: "32px",
            borderRadius: "6px",
            backgroundColor: "rgba(237, 66, 69, 0.15)",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "all 0.15s ease",
            color: "#ed4245",
          }}
          title="Отключиться"
        >
          <PhoneOff style={{ width: "16px", height: "16px" }} />
        </button>
      </div>

      {/* Встроенная анимация */}
      <style>{`
        @keyframes voicePanelSlideIn {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
