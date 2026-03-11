/**
 * Заголовок чата
 *
 * Верхняя панель с иконкой типа канала, названием и кнопкой поиска.
 * Высота 48px, нижняя граница для визуального разделения.
 *
 * @module features/chat/ChatHeader
 */

import { Hash, Volume2, Search } from "lucide-react";
import type { Channel } from "@/types";
import { useUIStore } from "@/store/useUIStore";
import { SearchPalette } from "@/features/search/SearchPalette";

/** Свойства компонента */
interface ChatHeaderProps {
  /** Данные канала */
  channel: Channel;
}

/**
 * Заголовок текущего канала.
 *
 * Отображает иконку (Hash для TEXT, Volume2 для VOICE),
 * название канала и кнопку поиска (Ctrl+K).
 */
export function ChatHeader({ channel }: ChatHeaderProps) {
  const Icon = channel.type === "TEXT" ? Hash : Volume2;
  const openSearchPalette = useUIStore((s) => s.openSearchPalette);

  return (
    <>
      <div
        className="flex items-center border-b border-[#232428] shrink-0"
        style={{ height: '48px', padding: '0 16px', gap: '10px' }}
      >
        <Icon
          className="text-muted-foreground"
          style={{ width: '20px', height: '20px', flexShrink: 0 }}
        />
        <h3 className="font-semibold text-foreground truncate flex-1" style={{ fontSize: '15px' }}>
          {channel.name}
        </h3>

        {/* Кнопка поиска */}
        <button
          onClick={openSearchPalette}
          className="flex items-center gap-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors cursor-pointer"
          style={{ padding: '6px 10px' }}
          title="Поиск (Ctrl+K)"
        >
          <Search style={{ width: '16px', height: '16px' }} />
          <span className="text-xs hidden sm:inline">Ctrl+K</span>
        </button>
      </div>

      {/* Поисковая палитра */}
      <SearchPalette />
    </>
  );
}
