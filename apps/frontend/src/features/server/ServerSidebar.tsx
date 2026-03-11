/**
 * Боковая панель серверов (ServerSidebar)
 *
 * Вертикальный список серверов пользователя (72px ширина).
 * Включает иконки серверов и кнопку создания нового сервера.
 *
 * Использует хук useServers для получения списка с кэшированием.
 *
 * @module features/server/ServerSidebar
 */

import { useNavigate, useParams } from "react-router-dom";
import { useServers } from "@/hooks/useServers";
import { ServerIcon } from "./ServerIcon";
import { AddServerButton } from "./AddServerButton";
import { Separator } from "@/components/ui/separator";

/**
 * Левая панель серверов.
 *
 * Отображает список серверов с иконками, разделитель
 * и кнопку создания нового сервера.
 * При клике на сервер выполняется навигация к /channels/:serverId.
 */
export function ServerSidebar() {
  const { serverId } = useParams<{ serverId: string }>();
  const navigate = useNavigate();
  const { data: servers, isLoading } = useServers();

  /**
   * Обработчик выбора сервера.
   * Навигирует к первому каналу сервера (или просто к серверу).
   */
  function handleServerClick(id: string) {
    navigate(`/channels/${id}`);
  }

  return (
    <div className="w-[72px] min-w-[72px] bg-[#1e1f22] flex flex-col items-center py-3 gap-2 overflow-y-auto sidebar-scrollbar">
      {/* Скелетон при загрузке */}
      {isLoading && (
        <>
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="w-12 h-12 rounded-[24px] bg-[#2b2d33] animate-pulse"
            />
          ))}
        </>
      )}

      {/* Список серверов */}
      {servers?.map((server) => (
        <ServerIcon
          key={server.id}
          name={server.name}
          iconUrl={server.iconUrl}
          isActive={server.id === serverId}
          onClick={() => handleServerClick(server.id)}
        />
      ))}

      {/* Разделитель */}
      <Separator className="w-8 my-1 bg-[#35363c]" />

      {/* Кнопка создания нового сервера */}
      <AddServerButton />
    </div>
  );
}
