/**
 * Основной вид Kanban-доски
 *
 * Полноэкранный компонент с горизонтальным скроллом колонок.
 * Кросс-браузерный стилизированный скроллбар (Chrome, Firefox, Safari).
 * Вертикальный скролл отключён на уровне доски.
 *
 * DnD: @dnd-kit/core, closestCorners, optimistic updates.
 * Перетаскивание инста-перемещает карточку к курсору.
 *
 * @module features/kanban/BoardView
 */

import { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import { Plus, LayoutDashboard, Loader2 } from "lucide-react";
import { BoardColumn } from "./BoardColumn";
import { BoardCard } from "./BoardCard";
import { CardDetailModal } from "./CardDetailModal";
import {
  fetchBoard,
  createColumn,
  updateColumn,
  deleteColumn,
  createCard,
  updateCard,
  moveCard,
  deleteCard,
} from "@/api/boards.api";
import type { ICard, IBoardWithDetails, IBoardColumnWithCards } from "@/types/board";

/** Свойства компонента */
interface BoardViewProps {
  boardId: string;
}

/**
 * Главный компонент Kanban-доски.
 */
export function BoardView({ boardId }: BoardViewProps) {
  const queryClient = useQueryClient();

  const { data: board, isLoading, error } = useQuery({
    queryKey: ["board", boardId],
    queryFn: () => fetchBoard(boardId),
    staleTime: 30_000,
  });

  const [activeCard, setActiveCard] = useState<ICard | null>(null);
  const [editingCard, setEditingCard] = useState<ICard | null>(null);
  const [isAddingColumn, setIsAddingColumn] = useState(false);
  const [newColumnName, setNewColumnName] = useState("");

  /** Сенсоры DnD — мгновенное перетаскивание (distance: 3) */
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 3 },
    })
  );

  /** Мутации */
  const moveMutation = useMutation({
    mutationFn: (params: { cardId: string; newColumnId: string; newPosition: number }) =>
      moveCard(boardId, params.cardId, params.newColumnId, params.newPosition),
  });

  const createColumnMutation = useMutation({
    mutationFn: (name: string) => createColumn(boardId, name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });

  const updateColumnMutation = useMutation({
    mutationFn: (params: { columnId: string; name: string }) =>
      updateColumn(boardId, params.columnId, { name: params.name }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });

  const deleteColumnMutation = useMutation({
    mutationFn: (columnId: string) => deleteColumn(boardId, columnId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });

  const createCardMutation = useMutation({
    mutationFn: (params: { columnId: string; title: string }) =>
      createCard(boardId, params.columnId, params.title),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });

  const updateCardMutation = useMutation({
    mutationFn: (params: { cardId: string; updates: { title?: string; description?: string | null; assigneeId?: string | null } }) =>
      updateCard(boardId, params.cardId, params.updates),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });

  const deleteCardMutation = useMutation({
    mutationFn: (cardId: string) => deleteCard(boardId, cardId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["board", boardId] }),
  });

  const findColumnByCardId = useCallback(
    (cardId: string): IBoardColumnWithCards | undefined => {
      return board?.columns.find((col) => col.cards.some((c) => c.id === cardId));
    },
    [board]
  );

  function handleDragStart(event: DragStartEvent) {
    const { active } = event;
    const data = active.data.current;
    if (data?.type === "card") {
      setActiveCard(data.card as ICard);
    }
  }

  /**
   * Optimistic перемещение карточки между колонками при drag-over.
   * Инста-перемещает к позиции курсора.
   */
  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over || !board) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    const activeColumn = findColumnByCardId(activeId);
    let overColumn: IBoardColumnWithCards | undefined;

    if (overId.startsWith("column-")) {
      overColumn = board.columns.find((c) => c.id === overId.replace("column-", ""));
    } else {
      overColumn = findColumnByCardId(overId);
    }

    if (!activeColumn || !overColumn || activeColumn.id === overColumn.id) return;

    queryClient.setQueryData<IBoardWithDetails>(["board", boardId], (old) => {
      if (!old) return old;
      const newColumns = old.columns.map((col) => {
        if (col.id === activeColumn.id) {
          return { ...col, cards: col.cards.filter((c) => c.id !== activeId) };
        }
        if (col.id === overColumn!.id) {
          const movedCard = activeColumn.cards.find((c) => c.id === activeId);
          if (!movedCard) return col;
          const overIndex = col.cards.findIndex((c) => c.id === overId);
          const newCards = [...col.cards];
          newCards.splice(overIndex >= 0 ? overIndex : newCards.length, 0, {
            ...movedCard,
            columnId: col.id,
          });
          return { ...col, cards: newCards };
        }
        return col;
      });
      return { ...old, columns: newColumns };
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveCard(null);

    if (!over || !board) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    let targetColumnId: string;
    if (overId.startsWith("column-")) {
      targetColumnId = overId.replace("column-", "");
    } else {
      const col = findColumnByCardId(overId);
      if (!col) return;
      targetColumnId = col.id;
    }

    const targetColumn = board.columns.find((c) => c.id === targetColumnId);
    if (!targetColumn) return;

    const newPosition = targetColumn.cards.findIndex((c) => c.id === activeId);
    const finalPosition = newPosition >= 0 ? newPosition : targetColumn.cards.length;

    moveMutation.mutate(
      { cardId: activeId, newColumnId: targetColumnId, newPosition: finalPosition },
      {
        onError: () => {
          queryClient.invalidateQueries({ queryKey: ["board", boardId] });
        },
      }
    );
  }

  const handleCreateCard = useCallback(
    (columnId: string, title: string) => createCardMutation.mutate({ columnId, title }),
    [createCardMutation]
  );

  const handleUpdateColumn = useCallback(
    (columnId: string, name: string) => updateColumnMutation.mutate({ columnId, name }),
    [updateColumnMutation]
  );

  const handleDeleteColumn = useCallback(
    (columnId: string) => deleteColumnMutation.mutate(columnId),
    [deleteColumnMutation]
  );

  const handleAddColumn = useCallback(() => {
    const trimmed = newColumnName.trim();
    if (!trimmed) return;
    createColumnMutation.mutate(trimmed);
    setNewColumnName("");
    setIsAddingColumn(false);
  }, [newColumnName, createColumnMutation]);

  const sortedColumns = useMemo(
    () => board?.columns?.slice().sort((a, b) => a.position - b.position) ?? [],
    [board]
  );

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#313338]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (error || !board) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#313338]">
        <LayoutDashboard className="w-10 h-10 text-muted-foreground/30 mb-3" />
        <p className="text-sm text-muted-foreground">Не удалось загрузить доску</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#313338] min-h-0 min-w-0">
      {/* Заголовок доски */}
      <div
        className="flex items-center gap-3 border-b border-[#1e1f22] shrink-0"
        style={{ height: "48px", padding: "0 20px" }}
      >
        <LayoutDashboard
          style={{ width: "18px", height: "18px", color: "var(--color-primary)", opacity: 0.7 }}
        />
        <h2 className="text-base font-semibold text-foreground truncate">{board.name}</h2>
        <span className="text-xs text-muted-foreground/40">
          {sortedColumns.length} {sortedColumns.length === 1 ? "колонка" : "колонок"}
        </span>
      </div>

      {/* Область колонок — горизонтальный скролл, слайдер СВЕРХУ */}
      <div
        className="flex-1 min-h-0 min-w-0 kanban-scroll"
        style={{
          overflowX: "auto",
          overflowY: "hidden",
          transform: "scaleY(-1)",
        }}
      >
        <div style={{ transform: "scaleY(-1)", padding: "16px", height: "100%" }}>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            <div
              className="flex h-full"
              style={{ gap: "16px", minWidth: "fit-content" }}
            >
              {sortedColumns.map((column) => (
                <BoardColumn
                  key={column.id}
                  column={column}
                  boardId={boardId}
                  onCreateCard={handleCreateCard}
                  onCardClick={setEditingCard}
                  onDeleteColumn={handleDeleteColumn}
                  onUpdateColumn={handleUpdateColumn}
                />
              ))}

              {/* Кнопка добавления колонки */}
              <div className="shrink-0" style={{ width: "300px" }}>
                {isAddingColumn ? (
                  <div
                    className="rounded-xl"
                    style={{
                      padding: "14px",
                      backgroundColor: "rgba(43, 45, 49, 0.6)",
                      border: "1px solid rgba(255,255,255,0.04)",
                    }}
                  >
                    <input
                      value={newColumnName}
                      onChange={(e) => setNewColumnName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleAddColumn();
                        if (e.key === "Escape") { setNewColumnName(""); setIsAddingColumn(false); }
                      }}
                      placeholder="Название колонки..."
                      autoFocus
                      className="w-full bg-[#1e1f22] border border-[#3f4147] rounded-xl text-foreground placeholder:text-muted-foreground/30 outline-none focus:border-primary/40 transition-colors"
                      style={{ height: "48px", padding: "0 16px", fontSize: "15px" }}
                    />
                    <div className="flex gap-2" style={{ marginTop: "8px" }}>
                      <button
                        onClick={() => { setNewColumnName(""); setIsAddingColumn(false); }}
                        className="flex-1 font-medium text-muted-foreground bg-[#2b2d33] hover:bg-[#35363c] hover:text-foreground rounded-xl transition-all cursor-pointer"
                        style={{ height: "40px", fontSize: "14px" }}
                      >
                        Отмена
                      </button>
                      <button
                        onClick={handleAddColumn}
                        className="flex-1 font-semibold text-white bg-primary hover:bg-primary/80 rounded-xl transition-all cursor-pointer"
                        style={{ height: "40px", fontSize: "14px" }}
                      >
                        Добавить
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setIsAddingColumn(true)}
                    className="flex items-center justify-center gap-2 w-full text-muted-foreground/40 hover:text-muted-foreground hover:bg-[rgba(43,45,49,0.4)] rounded-xl transition-all cursor-pointer"
                    style={{
                      height: "80px",
                      fontSize: "15px",
                      border: "1px dashed rgba(255,255,255,0.08)",
                    }}
                  >
                    <Plus style={{ width: "18px", height: "18px" }} />
                    <span>Добавить колонку</span>
                  </button>
                )}
              </div>
            </div>

            {/* DragOverlay */}
            <DragOverlay dropAnimation={null}>
              {activeCard && (
                <div style={{ width: "280px", opacity: 0.85, transform: "rotate(2deg)" }}>
                  <BoardCard card={activeCard} onClick={() => {}} />
                </div>
              )}
            </DragOverlay>
          </DndContext>
        </div>
      </div>

      {/* Модалка редактирования карточки */}
      <CardDetailModal
        card={editingCard}
        onClose={() => setEditingCard(null)}
        onSave={(cardId, updates) => updateCardMutation.mutate({ cardId, updates })}
        onDelete={(cardId) => deleteCardMutation.mutate(cardId)}
      />
    </div>
  );
}
