/**
 * Боковая панель каналов (ChannelSidebar)
 *
 * Отображает список каналов текущего сервера,
 * сгруппированных по категориям.
 * Включает секцию Kanban-досок.
 * Ширина: 240px.
 *
 * @module features/channel/ChannelSidebar
 */

import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DndContext, DragOverlay, useDroppable, PointerSensor, MouseSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";
import { Plus, UserPlus, LayoutDashboard, ChevronDown, FolderPlus, Hash, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useServerDetails } from "@/hooks/useServers";
import { useUIStore } from "@/store/useUIStore";
import { useHasPermission } from "@/hooks/usePermissions";
import { useMoveChannel, useReorderCategory } from "@/hooks/useCategories";
import { Permissions } from "@/types/permissions";
import { CategoryGroup } from "./CategoryGroup";
import { ChannelItem } from "./ChannelItem";
import { UserPanel } from "./UserPanel";
import { ServerHeaderDropdown } from "./ServerHeaderDropdown";
import { InviteModal } from "@/features/server/InviteModal";
import { ServerSettingsModal } from "@/features/server/settings/ServerSettingsModal";
import { ChannelSettingsModal } from "@/features/channel/settings/ChannelSettingsModal";
import { CategorySettingsModal } from "@/features/channel/settings/CategorySettingsModal";
import { CreateCategoryModal } from "./CreateCategoryModal";
import { ActiveVoicePanel } from "@/features/voice/ActiveVoicePanel";
import { CreateBoardModal } from "@/features/kanban/CreateBoardModal";
import { fetchBoards, createBoard } from "@/api/boards.api";
import type { Channel, Category } from "@/types";

/**
 * Панель каналов сервера.
 *
 * Структура:
 * - Заголовок с названием сервера
 * - Каналы без категории (если есть)
 * - Группы каналов по категориям
 * - Панель пользователя внизу
 */
export function ChannelSidebar() {
  const { serverId } = useParams<{ serverId: string }>();
  const { data: server, isLoading } = useServerDetails(serverId);
  const openCreateChannelModal = useUIStore((s) => s.openCreateChannelModal);
  const openCreateCategoryModal = useUIStore((s) => s.openCreateCategoryModal);
  const openInviteModal = useUIStore((s) => s.openInviteModal);
  const openServerSettings = useUIStore((s) => s.openServerSettings);

  /** RBAC: DnD доступен только с MANAGE_CHANNELS */
  const canManageChannels = useHasPermission(serverId, Permissions.MANAGE_CHANNELS);
  const canManageCategories = useHasPermission(serverId, Permissions.MANAGE_CATEGORIES);
  const isDndEnabled = !!canManageChannels;

  /** Хуки перемещения */
  const moveChannel = useMoveChannel(serverId || "");
  const reorderCategory = useReorderCategory(serverId || "");

  /** DnD: sensors с distance constraint (разделяет click и drag) */
  const pointerSensor = useSensor(PointerSensor, {
    activationConstraint: { distance: 8 },
  });
  const mouseSensor = useSensor(MouseSensor, {
    activationConstraint: { distance: 8 },
  });
  const sensors = useSensors(pointerSensor, mouseSensor);

  /** Активный перетаскиваемый элемент (для DragOverlay preview) */
  const [activeChannel, setActiveChannel] = useState<Channel | null>(null);
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);

  /**
   * Группирует каналы по categoryId.
   * Каналы без категории собираются отдельно.
   */
  function getChannelsByCategory(channels: Channel[]) {
    const uncategorized: Channel[] = [];
    const byCategory = new Map<string, Channel[]>();

    for (const channel of channels) {
      if (!channel.categoryId) {
        uncategorized.push(channel);
      } else {
        const list = byCategory.get(channel.categoryId) || [];
        list.push(channel);
        byCategory.set(channel.categoryId, list);
      }
    }

    return { uncategorized, byCategory };
  }

  /** Если сервер не выбран */
  if (!serverId) {
    return (
      <div className="w-60 min-w-[240px] bg-[#2b2d31] flex flex-col">
        <div className="flex-1 flex items-center justify-center">
          <p className="text-sm text-muted-foreground px-4 text-center">
            Выберите сервер
          </p>
        </div>
        <UserPanel />
      </div>
    );
  }

  /** Скелетон загрузки */
  if (isLoading) {
    return (
      <div className="w-60 min-w-[240px] bg-[#2b2d31] flex flex-col">
        <div className="h-12 px-4 flex items-center border-b border-[#1e1f22]">
          <div className="h-4 w-32 bg-[#35363c] rounded animate-pulse" />
        </div>
        <div className="flex-1 px-2 py-4 space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-8 bg-[#35363c] rounded animate-pulse" />
          ))}
        </div>
        <UserPanel />
      </div>
    );
  }

  if (!server) return null;

  const { uncategorized, byCategory } = getChannelsByCategory(server.channels);

  /** DnD: захват начала перетаскивания */
  function handleDragStart(event: DragStartEvent) {
    const data = event.active.data.current;
    if (data?.type === "channel") {
      setActiveChannel(data.channel as Channel);
      setActiveCategory(null);
    } else if (data?.type === "category") {
      setActiveCategory(data.category as Category);
      setActiveChannel(null);
    }
  }

  /** DnD: обработчик drop */
  function handleDragEnd(event: DragEndEvent) {
    setActiveChannel(null);
    setActiveCategory(null);

    const { active, over } = event;
    if (!over || !active.data.current) return;

    const activeData = active.data.current;
    const overId = String(over.id);

    /**
     * Случай 1: перетаскивание канала
     */
    if (activeData.type === "channel") {
      const channel = activeData.channel as Channel;

      /** Если drop на категорию */
      if (overId.startsWith("category-")) {
        const targetCategoryId = overId.replace("category-", "");
        if (channel.categoryId === targetCategoryId) return;
        moveChannel.mutate({
          channelId: channel.id,
          categoryId: targetCategoryId,
          position: 0,
        });
        return;
      }

      /** Если drop на uncategorized */
      if (overId === "uncategorized") {
        if (!channel.categoryId) return;
        moveChannel.mutate({
          channelId: channel.id,
          categoryId: null,
          position: 0,
        });
        return;
      }

      /** Если drop на другой канал (reorder внутри категории) */
      if (overId.startsWith("drop-channel-")) {
        const targetChannelId = overId.replace("drop-channel-", "");
        if (channel.id === targetChannelId) return;

        /** Найти целевой канал чтобы узнать его позицию */
        const targetChannel = server!.channels.find((ch) => ch.id === targetChannelId);
        if (!targetChannel) return;

        moveChannel.mutate({
          channelId: channel.id,
          categoryId: targetChannel.categoryId ?? null,
          position: targetChannel.position,
        });
        return;
      }
    }

    /**
     * Случай 2: перетаскивание категории
     */
    if (activeData.type === "category" && canManageCategories) {
      const category = activeData.category as Category;

      /** Если drop на другую категорию → swap positions */
      if (overId.startsWith("category-")) {
        const targetCategoryId = overId.replace("category-", "");
        if (category.id === targetCategoryId) return;

        const targetCat = server!.categories.find((c) => c.id === targetCategoryId);
        if (!targetCat) return;

        /** Обмен позициями */
        reorderCategory.mutate({ categoryId: category.id, position: targetCat.position });
        reorderCategory.mutate({ categoryId: targetCat.id, position: category.position });
        return;
      }
    }
  }

  return (
    <div className="w-60 min-w-[240px] bg-[#2b2d31] flex flex-col">
      {/* Заголовок с выпадающим меню сервера */}
      <ServerHeaderDropdown
        serverName={server.name}
        onOpenSettings={openServerSettings}
        onOpenInvite={openInviteModal}
      />

      {/* Список каналов */}
      <div className="flex-1 overflow-y-auto sidebar-scrollbar" style={{ padding: '8px 10px' }}>
        {/* Кнопки управления */}
        <div className="flex flex-col gap-0.5">
          {canManageChannels && (
            <button
              onClick={openCreateChannelModal}
              className="flex items-center w-full text-xs text-muted-foreground/60 hover:text-muted-foreground transition-colors cursor-pointer"
              style={{ gap: '6px', padding: '6px 4px' }}
            >
              <Plus style={{ width: '14px', height: '14px' }} />
              <span>Добавить канал</span>
            </button>
          )}

          {canManageCategories && (
            <button
              onClick={openCreateCategoryModal}
              className="flex items-center w-full text-xs text-muted-foreground/60 hover:text-muted-foreground transition-colors cursor-pointer"
              style={{ gap: '6px', padding: '6px 4px' }}
            >
              <FolderPlus style={{ width: '14px', height: '14px' }} />
              <span>Добавить категорию</span>
            </button>
          )}

          <button
            onClick={openInviteModal}
            className="flex items-center w-full text-xs text-muted-foreground/60 hover:text-muted-foreground transition-colors cursor-pointer"
            style={{ gap: '6px', padding: '6px 4px' }}
          >
            <UserPlus style={{ width: '14px', height: '14px' }} />
            <span>Пригласить</span>
          </button>
        </div>

        {/* DnD оболочка */}
        <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          {/* Каналы без категории */}
          {uncategorized.length > 0 && (
            <UncategorizedDropZone isDndEnabled={isDndEnabled}>
              {uncategorized.map((channel) => (
                <ChannelItem key={channel.id} channel={channel} isDndEnabled={isDndEnabled} />
              ))}
            </UncategorizedDropZone>
          )}

          {/* Группы по категориям */}
          {server.categories.map((category) => {
            const channels = byCategory.get(category.id) || [];
            return (
              <CategoryGroup
                key={category.id}
                category={category}
                channels={channels}
                isDndEnabled={isDndEnabled}
              />
            );
          })}

          {/* DragOverlay: превью перетаскиваемого элемента */}
          <DragOverlay dropAnimation={null}>
            {activeChannel && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(225, 29, 143, 0.18)',
                  color: '#fff',
                  fontSize: '14px',
                  fontWeight: 500,
                  boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
                  border: '1px solid rgba(225, 29, 143, 0.3)',
                  minWidth: '140px',
                  pointerEvents: 'none',
                }}
              >
                {activeChannel.type === 'TEXT'
                  ? <Hash style={{ width: '16px', height: '16px', opacity: 0.7 }} />
                  : <Volume2 style={{ width: '16px', height: '16px', opacity: 0.7 }} />
                }
                <span>{activeChannel.name}</span>
              </div>
            )}
            {activeCategory && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 14px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(225, 29, 143, 0.12)',
                  color: '#fff',
                  fontSize: '12px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
                  border: '1px solid rgba(225, 29, 143, 0.3)',
                  minWidth: '160px',
                  pointerEvents: 'none',
                }}
              >
                <FolderPlus style={{ width: '14px', height: '14px', opacity: 0.7 }} />
                <span>{activeCategory.name}</span>
              </div>
            )}
          </DragOverlay>
        </DndContext>

        {/* Секция Kanban-досок */}
        <BoardsSection serverId={serverId!} />
      </div>

      {/* Панель активного голосового соединения */}
      <ActiveVoicePanel />

      {/* Панель пользователя */}
      <UserPanel />

      {/* Модалка invite-ссылки */}
      <InviteModal />

      {/* Настройки сервера */}
      <ServerSettingsModal />

      {/* Настройки канала */}
      <ChannelSettingsModal />

      {/* Настройки категории */}
      <CategorySettingsModal />

      {/* Создание категории */}
      <CreateCategoryModal />
    </div>
  );
}

/**
 * Droppable зона для каналов без категории.
 */
function UncategorizedDropZone({
  isDndEnabled,
  children,
}: {
  isDndEnabled: boolean;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: "uncategorized",
    data: { type: "uncategorized" },
    disabled: !isDndEnabled,
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        marginTop: '8px',
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
        transition: 'background-color 150ms ease',
        backgroundColor: isOver ? 'rgba(225, 29, 143, 0.06)' : 'transparent',
        borderRadius: '6px',
        padding: isOver ? '4px' : '0',
      }}
    >
      {children}
    </div>
  );
}

/**
 * Секция Kanban-досок в боковой панели.
 *
 * Отображает список досок сервера с возможностью создания новых.
 */
function BoardsSection({ serverId }: { serverId: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { boardId } = useParams<{ boardId: string }>();

  const { data: boards = [] } = useQuery({
    queryKey: ["boards", serverId],
    queryFn: () => fetchBoards(serverId),
    staleTime: 30_000,
  });

  const createMutation = useMutation({
    mutationFn: (name: string) => createBoard(serverId, name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["boards", serverId] }),
  });

  return (
    <>
      <div style={{ marginTop: '16px' }}>
        {/* Разделитель — идентичен CategoryGroup */}
        <div
          style={{
            height: '1px',
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
            marginBottom: '12px',
          }}
        />

        {/* Заголовок — сворачиваемый, как CategoryGroup + кнопка «+» */}
        <div className="flex items-center" style={{ padding: '0 4px' }}>
          <button
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="flex items-center flex-1 text-xs font-semibold uppercase text-muted-foreground/70 hover:text-muted-foreground transition-colors cursor-pointer"
            style={{ gap: '4px', letterSpacing: '0.05em' }}
          >
            <ChevronDown
              className={cn(
                "transition-transform duration-200",
                isCollapsed && "-rotate-90"
              )}
              style={{ width: '12px', height: '12px' }}
            />
            <span className="truncate">Доски</span>
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="text-muted-foreground/40 hover:text-muted-foreground transition-colors cursor-pointer"
          >
            <Plus style={{ width: '14px', height: '14px' }} />
          </button>
        </div>

        {/* Список досок — сворачиваемый */}
        <div
          className={cn(
            "overflow-hidden transition-all duration-200",
            isCollapsed && "h-0"
          )}
          style={{
            marginTop: isCollapsed ? '0' : '6px',
            display: 'flex',
            flexDirection: 'column',
            gap: '1px',
          }}
        >
          {boards.map((board) => {
            const isActive = boardId === board.id;
            return (
              <button
                key={board.id}
                onClick={() => navigate(`/channels/${serverId}/boards/${board.id}`)}
                className="w-full flex items-center rounded-md text-[14px] transition-all duration-150 cursor-pointer"
                style={{
                  gap: '8px',
                  padding: '6px 10px',
                  backgroundColor: isActive ? 'rgba(225, 29, 143, 0.12)' : 'transparent',
                  color: isActive ? 'var(--color-foreground)' : 'var(--color-muted-foreground)',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = '#35363c';
                    e.currentTarget.style.color = 'rgba(250, 250, 250, 0.9)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = 'var(--color-muted-foreground)';
                  }
                }}
              >
                <LayoutDashboard
                  style={{
                    width: '18px',
                    height: '18px',
                    flexShrink: 0,
                    opacity: isActive ? 1 : 0.65,
                    color: isActive ? 'var(--color-primary)' : undefined,
                  }}
                />
                <span className="truncate flex-1 text-left">{board.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <CreateBoardModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={(name) => createMutation.mutate(name)}
      />
    </>
  );
}
