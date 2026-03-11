/**
 * Основной layout приложения (авторизованная зона)
 *
 * Трехколоночная структура:
 * 1. ServerSidebar (72px) -- список серверов
 * 2. ChannelSidebar (240px) -- каналы текущего сервера
 * 3. MainContent (остальное) -- чат/контент
 *
 * Дополнительно:
 * - VoiceRoomLayer оборачивает MainContent, предоставляя
 *   LiveKitRoom контекст при активном голосовом соединении.
 * - Модальные окна создания сервера и канала
 *
 * @module pages/AppLayout
 */

import { ServerSidebar } from "@/features/server/ServerSidebar";
import { ChannelSidebar } from "@/features/channel/ChannelSidebar";
import { MainContent } from "@/features/chat/MainContent";
import { CreateServerModal } from "@/features/server/CreateServerModal";
import { CreateChannelModal } from "@/features/channel/CreateChannelModal";
import { VoiceRoomLayer } from "@/features/voice/VoiceRoomLayer";

/**
 * Layout авторизованного пользователя.
 *
 * VoiceRoomLayer оборачивает MainContent:
 * - При активном соединении: MainContent внутри LiveKitRoom (хуки работают)
 * - Без соединения: MainContent рендерится напрямую
 */
export function AppLayout() {
  return (
    <>
      <div className="h-screen flex overflow-hidden">
        {/* Левая панель серверов */}
        <ServerSidebar />

        {/* Панель каналов текущего сервера */}
        <ChannelSidebar />

        {/* Основная зона контента (обернута LiveKitRoom при голосовом соединении) */}
        <VoiceRoomLayer>
          <MainContent />
        </VoiceRoomLayer>
      </div>

      {/* Глобальные модальные окна */}
      <CreateServerModal />
      <CreateChannelModal />
    </>
  );
}
