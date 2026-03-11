/**
 * Сетка участников голосовой комнаты
 *
 * CSS Grid сетка, отображающая ParticipantTile для каждого
 * участника голосовой комнаты. Поддерживает два режима:
 *
 * 1. Обычный (compact=false): Адаптивная сетка с крупными карточками
 * 2. Компактный (compact=true): Горизонтальная полоска с маленькими аватарами
 *    (используется когда активна демонстрация экрана)
 *
 * Использует хук useParticipants() для получения списка
 * всех участников (локальных и удаленных).
 *
 * @module features/voice/ParticipantGrid
 */

import { useParticipants } from "@livekit/components-react";
import { ParticipantTile } from "./ParticipantTile";

/** Свойства компонента ParticipantGrid */
interface ParticipantGridProps {
  /** Карта userId -> username */
  userMap?: Map<string, string>;
  /** Карта userId -> avatarUrl */
  avatarMap?: Map<string, string>;
  /** Компактный режим (горизонтальная полоска) */
  compact?: boolean;
}

/**
 * Адаптивная сетка участников.
 *
 * Обычный режим (колонки):
 * - 1 участник: 1 колонка (по центру)
 * - 2-4 участника: 2 колонки
 * - 5+ участников: 3 колонки
 *
 * Компактный режим:
 * - Горизонтальный ряд с маленькими аватарами (48px)
 * - Горизонтальный скролл при overflow
 */
export function ParticipantGrid({ userMap, avatarMap, compact = false }: ParticipantGridProps) {
  const participants = useParticipants();

  /** Компактный режим: горизонтальная полоска */
  if (compact) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "8px 16px",
          overflowX: "auto",
          flexShrink: 0,
          borderTop: "1px solid rgba(255, 255, 255, 0.06)",
          backgroundColor: "rgba(0, 0, 0, 0.1)",
        }}
      >
        {participants.map((participant) => (
          <ParticipantTile
            key={participant.identity}
            participant={participant}
            userMap={userMap}
            avatarMap={avatarMap}
            compact
          />
        ))}
      </div>
    );
  }

  /** Обычный режим: адаптивная CSS Grid */
  const columns = participants.length <= 1 ? 1 : participants.length <= 4 ? 2 : 3;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flex: 1,
        padding: "12px 0",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${columns}, minmax(160px, 1fr))`,
          gap: "12px",
          padding: "24px",
          maxWidth: columns === 1 ? "240px" : columns === 2 ? "480px" : "720px",
          margin: "0 auto",
          width: "100%",
        }}
      >
        {participants.map((participant) => (
          <ParticipantTile
            key={participant.identity}
            participant={participant}
            userMap={userMap}
            avatarMap={avatarMap}
          />
        ))}
      </div>
    </div>
  );
}
