/**
 * Группа каналов по категории
 *
 * Отображает заголовок категории (сворачиваемый),
 * список каналов, и кнопки управления (добавить канал, настройки).
 * Является droppable зоной для drag-n-drop каналов.
 *
 * @module features/channel/CategoryGroup
 */

import { useState } from "react";
import { useParams } from "react-router-dom";
import { ChevronDown, Plus, Settings } from "lucide-react";
import { useDroppable, useDraggable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { useHasPermission } from "@/hooks/usePermissions";
import { Permissions } from "@/types/permissions";
import { useUIStore } from "@/store/useUIStore";
import { ChannelItem } from "./ChannelItem";
import type { Category, Channel } from "@/types";

/** Свойства компонента CategoryGroup */
interface CategoryGroupProps {
  /** Данные категории */
  category: Category;
  /** Каналы, принадлежащие этой категории */
  channels: Channel[];
  /** Включён ли DnD (только для админов) */
  isDndEnabled?: boolean;
}

/**
 * Группа каналов внутри категории.
 *
 * Заголовок категории кликабелен -- сворачивает/разворачивает
 * список каналов с плавной анимацией.
 * Кнопки "+"/settings видны только при MANAGE_CHANNELS/MANAGE_CATEGORIES.
 * Является droppable зоной для перетаскивания каналов.
 */
export function CategoryGroup({ category, channels, isDndEnabled = false }: CategoryGroupProps) {
  const { serverId } = useParams<{ serverId: string }>();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const openCreateChannelModal = useUIStore((s) => s.openCreateChannelModal);
  const openCategorySettings = useUIStore((s) => s.openCategorySettings);

  /** RBAC: проверка прав */
  const canManageChannels = useHasPermission(serverId, Permissions.MANAGE_CHANNELS);
  const canManageCategories = useHasPermission(serverId, Permissions.MANAGE_CATEGORIES);

  /** DnD: droppable зона (для приёма каналов) */
  const { setNodeRef: dropRef, isOver } = useDroppable({
    id: `category-${category.id}`,
    data: { type: "category", categoryId: category.id },
    disabled: !isDndEnabled,
  });

  /** DnD: draggable (для перетаскивания самой категории) */
  const {
    attributes: dragAttributes,
    listeners: dragListeners,
    setNodeRef: dragNodeRef,
    isDragging,
  } = useDraggable({
    id: `drag-category-${category.id}`,
    data: { type: "category", category },
    disabled: !isDndEnabled || !canManageCategories,
  });

  /** Комбинированный ref: droppable + draggable */
  function combinedRef(node: HTMLDivElement | null) {
    dropRef(node);
    dragNodeRef(node);
  }

  return (
    <div
      ref={combinedRef}
      {...dragAttributes}
      {...dragListeners}
      style={{
        marginTop: '16px',
        transition: 'background-color 150ms ease, opacity 150ms ease',
        backgroundColor: isOver ? 'rgba(225, 29, 143, 0.06)' : 'transparent',
        borderRadius: '6px',
        opacity: isDragging ? 0.4 : 1,
        touchAction: 'none',
      }}
    >
      {/* Разделитель */}
      <div
        style={{
          height: '1px',
          backgroundColor: 'rgba(255, 255, 255, 0.06)',
          marginBottom: '12px',
        }}
      />

      {/* Заголовок категории (drag handle для категории) */}
      <div className="flex items-center group" style={{ padding: '0 4px' }}>
        <button
          onClick={() => setIsCollapsed((prev) => !prev)}
          className="flex items-center flex-1 text-xs font-semibold uppercase text-muted-foreground/70 hover:text-muted-foreground transition-colors cursor-pointer"
          style={{ gap: '4px', letterSpacing: '0.05em' }}
          {...dragListeners}
        >
          <ChevronDown
            className={cn(
              "transition-transform duration-200",
              isCollapsed && "-rotate-90"
            )}
            style={{ width: '12px', height: '12px' }}
          />
          <span className="truncate">{category.name}</span>
        </button>

        {/* Кнопки управления (видны при наведении или при наличии прав) */}
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          {canManageChannels && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                openCreateChannelModal();
              }}
              className="text-muted-foreground/40 hover:text-muted-foreground transition-colors cursor-pointer"
              title="Добавить канал"
            >
              <Plus style={{ width: '14px', height: '14px' }} />
            </button>
          )}
          {canManageCategories && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                openCategorySettings(category.id);
              }}
              className="text-muted-foreground/40 hover:text-muted-foreground transition-colors cursor-pointer"
              title="Настройки категории"
            >
              <Settings style={{ width: '14px', height: '14px' }} />
            </button>
          )}
        </div>
      </div>

      {/* Список каналов */}
      <div
        className={cn(
          "overflow-hidden transition-all duration-200",
          isCollapsed && "h-0"
        )}
        style={{
          marginTop: isCollapsed ? '0' : '6px',
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
        }}
      >
        {channels.map((channel) => (
          <ChannelItem
            key={channel.id}
            channel={channel}
            isDndEnabled={isDndEnabled}
          />
        ))}

        {/* Пустая зона для drop, если каналов нет */}
        {channels.length === 0 && isDndEnabled && (
          <div
            className="text-muted-foreground/30 text-center"
            style={{
              padding: '12px',
              fontSize: '12px',
              border: isOver ? '1px dashed rgba(225, 29, 143, 0.3)' : '1px dashed rgba(255,255,255,0.06)',
              borderRadius: '4px',
              transition: 'border-color 150ms ease',
            }}
          >
            Перетащите канал сюда
          </div>
        )}
      </div>
    </div>
  );
}
