/**
 * Индикатор набора текста / "думает"
 *
 * Отображает анимированный текст "X печатает..." или "X думает..."
 * когда другие пользователи набирают сообщение или бот обрабатывает запрос.
 *
 * @module features/chat/TypingIndicator
 */

import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { useTypingStore } from "@/store/useTypingStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useServerMembers } from "@/hooks/useServers";

/** Свойства компонента */
interface TypingIndicatorProps {
  /** Идентификатор канала */
  channelId: string;
}

/**
 * Индикатор печатающих/думающих пользователей.
 *
 * Отображает имена печатающих/думающих (кроме текущего пользователя).
 * Приоритет: "думает" > "печатает" для одного и того же пользователя.
 */
export function TypingIndicator({ channelId }: TypingIndicatorProps) {
  const { serverId } = useParams<{ serverId: string }>();
  const typingSet = useTypingStore((s) => s.typingUsers.get(channelId));
  const thinkingSet = useTypingStore((s) => s.thinkingUsers.get(channelId));
  const currentUserId = useAuthStore((s) => s.user?.id);
  const { data: members } = useServerMembers(serverId);

  /** Маппинг userId -> username из members + бот */
  const memberMap = useMemo(() => {
    const map = new Map<string, string>();
    // AI Bot
    map.set("00000000-0000-4000-8000-000000000000", "AvangardAI");
    if (members) {
      for (const m of members) {
        map.set(m.userId, m.username);
      }
    }
    return map;
  }, [members]);

  /** Думающие пользователи (кроме себя) */
  const otherThinking = useMemo(() => {
    if (!thinkingSet || thinkingSet.size === 0) return [];
    return Array.from(thinkingSet).filter((id) => id !== currentUserId);
  }, [thinkingSet, currentUserId]);

  /** Печатающие пользователи (кроме себя и тех, кто "думает") */
  const otherTyping = useMemo(() => {
    if (!typingSet || typingSet.size === 0) return [];
    return Array.from(typingSet).filter(
      (id) => id !== currentUserId && !otherThinking.includes(id)
    );
  }, [typingSet, currentUserId, otherThinking]);

  if (otherTyping.length === 0 && otherThinking.length === 0) {
    return <div style={{ height: '20px' }} />;
  }

  /** Формирование текста */
  const parts: string[] = [];

  if (otherThinking.length > 0) {
    const names = otherThinking.map((id) => memberMap.get(id) || id.slice(0, 8));
    if (names.length === 1) {
      parts.push(`${names[0]} думает`);
    } else {
      parts.push(`${names[0]} и ещё ${names.length - 1} думают`);
    }
  }

  if (otherTyping.length > 0) {
    const names = otherTyping.map((id) => memberMap.get(id) || id.slice(0, 8));
    if (names.length === 1) {
      parts.push(`${names[0]} печатает`);
    } else if (names.length === 2) {
      parts.push(`${names[0]} и ${names[1]} печатают`);
    } else {
      parts.push(`${names[0]} и ещё ${names.length - 1} печатают`);
    }
  }

  const text = parts.join(", ");

  return (
    <div style={{ height: '20px', padding: '0 16px' }}>
      <div className="flex items-center" style={{ gap: '6px' }}>
        {/* Анимированные точки */}
        <div className="flex" style={{ gap: '2px' }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="bg-foreground/50 rounded-full"
              style={{
                width: '4px',
                height: '4px',
                animation: `typing-dot 1.4s infinite ${i * 0.2}s`,
              }}
            />
          ))}
        </div>
        <span className="text-muted-foreground" style={{ fontSize: '11px' }}>
          {text}...
        </span>
      </div>
    </div>
  );
}
