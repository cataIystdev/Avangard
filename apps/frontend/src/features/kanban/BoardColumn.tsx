/**
 * Колонка Kanban-доски
 *
 * Контейнер для карточек с поддержкой drag-and-drop.
 * Sticky заголовок (название по центру, крупное).
 * Кнопка «Добавить карточку» сверху — большой прямоугольник.
 * Вертикальный скролл внутри колонки (заголовок не съезжает).
 *
 * @module features/kanban/BoardColumn
 */

import { useState } from "react";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { Plus, Trash2, Check, X } from "lucide-react";
import { BoardCard } from "./BoardCard";
import type { IBoardColumnWithCards, ICard } from "@/types/board";

/** Свойства компонента */
interface BoardColumnProps {
  column: IBoardColumnWithCards;
  boardId: string;
  onCreateCard: (columnId: string, title: string) => void;
  onCardClick: (card: ICard) => void;
  onDeleteColumn: (columnId: string) => void;
  onUpdateColumn: (columnId: string, name: string) => void;
  userMap?: Map<string, string>;
}

/**
 * Колонка Kanban-доски с сортируемыми карточками.
 *
 * - Sticky header: название по центру, счётчик, удаление
 * - «Добавить карточку» сверху: большой прямоугольник
 * - Вертикальный скролл карточек (header не scrollable)
 */
export function BoardColumn({
  column,
  onCreateCard,
  onCardClick,
  onDeleteColumn,
  onUpdateColumn,
  userMap,
}: BoardColumnProps) {
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [editName, setEditName] = useState(column.name);

  const { setNodeRef, isOver } = useDroppable({
    id: `column-${column.id}`,
    data: { type: "column", column },
  });

  const cardIds = column.cards.map((c) => c.id);

  function handleAddCard() {
    const trimmed = newCardTitle.trim();
    if (!trimmed) return;
    onCreateCard(column.id, trimmed);
    setNewCardTitle("");
    setIsAddingCard(false);
  }

  function handleSaveName() {
    const trimmed = editName.trim();
    if (trimmed && trimmed !== column.name) {
      onUpdateColumn(column.id, trimmed);
    }
    setIsEditingName(false);
  }

  return (
    <div
      className="flex flex-col rounded-xl shrink-0"
      style={{
        width: "300px",
        maxHeight: "100%",
        backgroundColor: "rgba(43, 45, 49, 0.6)",
        border: isOver
          ? "1px solid rgba(225, 29, 143, 0.3)"
          : "1px solid rgba(255,255,255,0.04)",
        transition: "border-color 0.2s",
      }}
    >
      {/* ===== Sticky Header ===== */}
      <div className="shrink-0" style={{ padding: "14px 14px 0" }}>
        {/* Название колонки — по центру, крупное */}
        <div className="flex items-center justify-between" style={{ marginBottom: "10px" }}>
          {isEditingName ? (
            <div className="flex items-center gap-1.5 flex-1">
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSaveName();
                  if (e.key === "Escape") { setEditName(column.name); setIsEditingName(false); }
                }}
                autoFocus
                className="flex-1 font-bold bg-transparent border-b border-primary/40 outline-none text-foreground text-center"
                style={{ fontSize: "16px", padding: "2px 0" }}
              />
              <button onClick={handleSaveName} className="text-green-400 hover:text-green-300 cursor-pointer">
                <Check style={{ width: "15px", height: "15px" }} />
              </button>
              <button
                onClick={() => { setEditName(column.name); setIsEditingName(false); }}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X style={{ width: "15px", height: "15px" }} />
              </button>
            </div>
          ) : (
            <>
              <button
                onClick={() => setIsEditingName(true)}
                className="font-bold text-foreground/90 hover:text-foreground transition-colors truncate cursor-pointer text-center flex-1"
                style={{ fontSize: "16px" }}
              >
                {column.name}
              </button>
              <div className="flex items-center gap-2 ml-2 shrink-0">
                <span className="text-xs text-muted-foreground/50 tabular-nums">
                  {column.cards.length}
                </span>
                <button
                  onClick={() => onDeleteColumn(column.id)}
                  className="text-muted-foreground/30 hover:text-red-400 transition-colors cursor-pointer"
                  title="Удалить колонку"
                >
                  <Trash2 style={{ width: "14px", height: "14px" }} />
                </button>
              </div>
            </>
          )}
        </div>

        {/* ===== Кнопка добавления карточки — СВЕРХУ ===== */}
        {isAddingCard ? (
          <div style={{ marginBottom: "10px" }}>
            <input
              value={newCardTitle}
              onChange={(e) => setNewCardTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAddCard();
                if (e.key === "Escape") { setNewCardTitle(""); setIsAddingCard(false); }
              }}
              placeholder="Заголовок карточки..."
              autoFocus
              className="w-full bg-[#1e1f22] border border-[#3f4147] rounded-xl text-foreground placeholder:text-muted-foreground/30 outline-none focus:border-primary/40 transition-colors"
              style={{ fontSize: "14px", padding: "10px 14px" }}
            />
            <div className="flex gap-2" style={{ marginTop: "8px" }}>
              <button
                onClick={() => { setNewCardTitle(""); setIsAddingCard(false); }}
                className="flex-1 font-medium text-muted-foreground bg-[#2b2d33] hover:bg-[#35363c] hover:text-foreground rounded-xl transition-all cursor-pointer"
                style={{ height: "40px", fontSize: "14px" }}
              >
                Отмена
              </button>
              <button
                onClick={handleAddCard}
                className="flex-1 font-semibold text-white bg-primary hover:bg-primary/80 rounded-xl transition-all cursor-pointer"
                style={{ height: "40px", fontSize: "14px" }}
              >
                Добавить
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setIsAddingCard(true)}
            className="flex items-center justify-center gap-2 w-full text-muted-foreground/50 hover:text-muted-foreground hover:bg-[#35363c] rounded-xl transition-all cursor-pointer"
            style={{
              height: "42px",
              fontSize: "14px",
              border: "1px dashed rgba(255,255,255,0.08)",
              marginBottom: "10px",
            }}
          >
            <Plus style={{ width: "16px", height: "16px" }} />
            <span>Добавить карточку</span>
          </button>
        )}
      </div>

      {/* ===== Список карточек — с вертикальным скроллом ===== */}
      <div
        ref={setNodeRef}
        className="flex-1 min-h-0 overflow-y-auto sidebar-scrollbar"
        style={{ padding: "0 10px 10px", display: "flex", flexDirection: "column", gap: "8px" }}
      >
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {column.cards.map((card) => (
            <BoardCard
              key={card.id}
              card={card}
              onClick={onCardClick}
              userMap={userMap}
            />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}
