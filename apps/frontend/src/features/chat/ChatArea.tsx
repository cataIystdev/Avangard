/**
 * Контейнер чата
 *
 * Объединяет ChatHeader, MessageList, TypingIndicator и MessageInput
 * в единую вертикальную структуру, занимающую всё доступное пространство.
 *
 * @module features/chat/ChatArea
 */

import { ChatHeader } from "./ChatHeader";
import { MessageList } from "./MessageList";
import { MessageInput } from "./MessageInput";
import { TypingIndicator } from "./TypingIndicator";
import type { Channel } from "@/types";

/** Свойства компонента */
interface ChatAreaProps {
  /** Идентификатор канала */
  channelId: string;
  /** Данные канала */
  channel: Channel;
}

/**
 * Контейнер чата текстового канала.
 *
 * Структура (flex column, height 100%):
 * 1. ChatHeader (48px, shrink-0)
 * 2. MessageList (flex-1, виртуализированный)
 * 3. TypingIndicator (20px)
 * 4. MessageInput (auto-height, shrink-0)
 */
export function ChatArea({ channelId, channel }: ChatAreaProps) {
  return (
    <div className="flex-1 flex flex-col bg-[#313338]" style={{ height: '100%' }}>
      <ChatHeader channel={channel} />
      <MessageList channelId={channelId} channelName={channel.name} />
      <TypingIndicator channelId={channelId} />
      <MessageInput key={channelId} channelId={channelId} channelName={channel.name} />
    </div>
  );
}
