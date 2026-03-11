/**
 * Основная зона контента
 *
 * Занимает оставшееся пространство справа от ChannelSidebar.
 * Отображает:
 * - ChatArea для текстовых каналов
 * - VoiceRoomView для голосовых каналов
 * - BoardView для Kanban-досок
 * - Приглашение выбрать сервер/канал
 *
 * @module features/chat/MainContent
 */

import { useParams } from "react-router-dom";
import { MessageSquare } from "lucide-react";
import { useServerDetails } from "@/hooks/useServers";
import { ChatArea } from "./ChatArea";
import { VoiceRoomView } from "@/features/voice/VoiceRoomView";
import { BoardView } from "@/features/kanban/BoardView";

/**
 * Основная зона контента приложения.
 *
 * Приоритет роутинга:
 * 1. boardId -> BoardView (Kanban-доска)
 * 2. channelId + VOICE -> VoiceRoomView
 * 3. channelId + TEXT -> ChatArea
 * 4. Без выбора -> приглашение
 */
export function MainContent() {
  const { serverId, channelId, boardId } = useParams<{
    serverId: string;
    channelId: string;
    boardId: string;
  }>();
  const { data: server } = useServerDetails(serverId);

  /** Kanban-доска */
  if (boardId) {
    return <BoardView boardId={boardId} />;
  }

  /** Получение данных текущего канала */
  const currentChannel = server?.channels.find((ch) => ch.id === channelId);

  /** Если канал не выбран */
  if (!channelId || !currentChannel) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#313338]">
        <div className="flex flex-col items-center gap-4 animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-primary/5 flex items-center justify-center border border-primary/10">
            <MessageSquare className="w-8 h-8 text-primary/40" />
          </div>
          <div className="text-center">
            <h3 className="text-lg font-semibold text-foreground/80">
              {serverId ? "Выберите канал" : "Выберите сервер"}
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              {serverId
                ? "Выберите канал в боковой панели для начала общения"
                : "Выберите сервер в левой панели"}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /** Голосовой канал -- VoiceRoomView */
  if (currentChannel.type === "VOICE") {
    return <VoiceRoomView channel={currentChannel} />;
  }

  /** Текстовый канал -- полноценный чат */
  return <ChatArea channelId={channelId} channel={currentChannel} />;
}
