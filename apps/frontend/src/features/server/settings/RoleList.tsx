/**
 * Список ролей с DnD-сортировкой (RoleList)
 *
 * Отображает роли сервера с возможностью:
 * - Выбора роли для редактирования (клик)
 * - Изменения порядка (drag-and-drop через @dnd-kit)
 * - Создания новой роли (кнопка)
 *
 * Роль @everyone (position=0) отображается внизу и не перемещается.
 *
 * @module features/server/settings/RoleList
 */

import { Plus, GripVertical } from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import { useCreateRole, useUpdateRole } from "@/hooks/useRoles";
import type { IRole } from "@/types";

/** Свойства компонента RoleList */
interface RoleListProps {
  serverId: string;
  roles: IRole[];
  selectedRoleId: string | null;
  onSelectRole: (id: string) => void;
}

/**
 * Элемент роли с поддержкой drag-and-drop.
 */
function SortableRoleItem({
  role,
  isSelected,
  onSelect,
}: {
  role: IRole;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: role.id, disabled: role.position === 0 });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        padding: "8px",
      }}
      className={cn(
        "flex items-center gap-[8px] rounded-[4px]",
        "transition-colors duration-100 cursor-pointer group",
        isSelected
          ? "bg-[#404249] text-white"
          : "text-[#b5bac1] hover:bg-[#35363c]/70 hover:text-[#dbdee1]",
        isDragging && "opacity-80 shadow-lg"
      )}
      onClick={onSelect}
    >
      {/* Ручка перетаскивания */}
      {role.position > 0 && (
        <div
          {...attributes}
          {...listeners}
          className="opacity-0 group-hover:opacity-60 cursor-grab active:cursor-grabbing shrink-0"
          style={{ padding: "4px 0 4px 4px" }}
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical style={{ width: "14px", height: "14px" }} />
        </div>
      )}

      {/* Индикатор цвета */}
      <div
        className="rounded-full shrink-0"
        style={{
          width: "12px",
          height: "12px",
          backgroundColor: role.color,
          marginLeft: role.position === 0 ? "8px" : "0",
        }}
      />

      {/* Название */}
      <span className="truncate" style={{ fontSize: "15px", lineHeight: "20px", fontWeight: 500 }}>
        {role.name}
      </span>
    </div>
  );
}

/**
 * Список ролей с DnD сортировкой.
 *
 * Роли сортируются по position в убывающем порядке
 * (высшая позиция сверху). @everyone всегда внизу.
 */
export function RoleList({ serverId, roles, selectedRoleId, onSelectRole }: RoleListProps) {
  const createRole = useCreateRole(serverId);
  const updateRole = useUpdateRole(serverId);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  /** Роли в порядке убывания position (высшая сверху), @everyone внизу */
  const sortedRoles = [...roles].sort((a, b) => b.position - a.position);

  /** Роли доступные для DnD (без @everyone) */
  const draggableRoles = sortedRoles.filter((r) => r.position > 0);
  const everyoneRole = sortedRoles.find((r) => r.position === 0);

  /**
   * Обработчик завершения перетаскивания.
   */
  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeRole = draggableRoles.find((r) => r.id === active.id);
    const overRole = draggableRoles.find((r) => r.id === over.id);

    if (!activeRole || !overRole) return;

    /** Обмен позициями */
    updateRole.mutate({
      roleId: activeRole.id,
      data: { position: overRole.position },
    });
    updateRole.mutate({
      roleId: overRole.id,
      data: { position: activeRole.position },
    });
  }

  /**
   * Создание новой роли с дефолтными параметрами.
   */
  function handleCreateRole() {
    createRole.mutate({ name: "новая роль" });
  }

  return (
    <div style={{ width: "220px", minWidth: "220px", flexShrink: 0 }}>
      {/* Кнопка создания */}
      <button
        type="button"
        onClick={handleCreateRole}
        disabled={createRole.isPending}
        className={cn(
          "flex items-center gap-[6px] w-full rounded-[4px]",
          "bg-primary hover:bg-primary-hover text-white transition-colors duration-100 cursor-pointer",
          "disabled:opacity-50 disabled:cursor-not-allowed"
        )}
        style={{ padding: "8px 12px", fontSize: "14px", lineHeight: "20px", fontWeight: 600, marginBottom: "12px" }}
      >
        <Plus style={{ width: "16px", height: "16px" }} />
        <span>Создать роль</span>
      </button>

      {/* DnD список ролей */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={draggableRoles.map((r) => r.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-[2px]">
            {draggableRoles.map((role) => (
              <SortableRoleItem
                key={role.id}
                role={role}
                isSelected={role.id === selectedRoleId}
                onSelect={() => onSelectRole(role.id)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {/* @everyone -- внизу, не перемещается */}
      {everyoneRole && (
        <div style={{ marginTop: "8px", paddingTop: "8px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <div
            className={cn(
              "flex items-center gap-[8px] rounded-[4px] cursor-pointer",
              "transition-colors duration-100",
              everyoneRole.id === selectedRoleId
                ? "bg-[#404249] text-white"
                : "text-[#b5bac1] hover:bg-[#35363c]/70 hover:text-[#dbdee1]"
            )}
            style={{ padding: "8px 8px" }}
            onClick={() => onSelectRole(everyoneRole.id)}
          >
            <div
              className="rounded-full shrink-0"
              style={{ width: "12px", height: "12px", backgroundColor: everyoneRole.color }}
            />
            <span style={{ fontSize: "15px", lineHeight: "20px", fontWeight: 500 }}>@member</span>
          </div>
        </div>
      )}
    </div>
  );
}
