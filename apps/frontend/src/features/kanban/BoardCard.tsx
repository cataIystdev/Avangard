/**
 * Карточка Kanban-доски
 *
 * Перетаскиваемый элемент с использованием @dnd-kit/sortable.
 * Заголовок: 1 строка, ellipsis, клик → развернуть (автоперенос).
 * Описание: 6 строк с автопереносом, остальное свёрнуто, клик → развернуть.
 * Иконка редактирования (Pencil) в правом верхнем углу.
 *
 * @module features/kanban/BoardCard
 */

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Pencil, User } from "lucide-react";
import type { ICard } from "@/types/board";

/** Свойства компонента */
interface BoardCardProps {
  card: ICard;
  onClick: (card: ICard) => void;
  userMap?: Map<string, string>;
}

/**
 * Перетаскиваемая карточка Kanban-доски.
 *
 * Заголовок: 1 строка + ellipsis, клик разворачивает.
 * Описание: 6 строк + fade, клик разворачивает.
 */
export function BoardCard({ card, onClick, userMap }: BoardCardProps) {
  const [titleExpanded, setTitleExpanded] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: { type: "card", card },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const assigneeName = card.assigneeId && userMap
    ? userMap.get(card.assigneeId) ?? null
    : null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group relative"
      {...attributes}
      {...listeners}
    >
      <div
        className="rounded-xl cursor-pointer transition-all duration-150"
        style={{
          padding: "14px 16px",
          backgroundColor: "rgba(30, 31, 34, 0.9)",
          borderWidth: "1px",
          borderStyle: "solid",
          borderColor: isDragging ? "var(--color-primary)" : "rgba(255,255,255,0.06)",
          boxShadow: isDragging
            ? "0 8px 24px rgba(225, 29, 143, 0.2)"
            : "0 1px 4px rgba(0,0,0,0.25)",
        }}
      >
        {/* Иконка редактирования — правый верхний угол */}
        <button
          onClick={(e) => { e.stopPropagation(); onClick(card); }}
          className="absolute opacity-0 group-hover:opacity-70 hover:!opacity-100 transition-opacity cursor-pointer"
          style={{ top: "10px", right: "10px", zIndex: 2 }}
        >
          <Pencil style={{ width: "14px", height: "14px", color: "var(--color-muted-foreground)" }} />
        </button>

        {/* Заголовок — 1 строка / развёрнутый */}
        <p
          onClick={(e) => { e.stopPropagation(); setTitleExpanded(!titleExpanded); }}
          className="font-bold text-foreground/95 cursor-pointer"
          style={{
            fontSize: "15px",
            lineHeight: "1.35",
            paddingRight: "24px",
            ...(titleExpanded
              ? { wordBreak: "break-word" as const }
              : {
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap" as const,
                }),
          }}
        >
          {card.title}
        </p>

        {/* Описание — 6 строк / развёрнутое */}
        {card.description && (
          <div
            onClick={(e) => { e.stopPropagation(); setDescExpanded(!descExpanded); }}
            className="cursor-pointer relative"
            style={{ marginTop: "8px" }}
          >
            <p
              className="text-xs text-muted-foreground/70"
              style={{
                lineHeight: "1.5",
                wordBreak: "break-word",
                ...(descExpanded
                  ? {}
                  : {
                      overflow: "hidden",
                      display: "-webkit-box",
                      WebkitLineClamp: 6,
                      WebkitBoxOrient: "vertical" as const,
                    }),
              }}
            >
              {card.description}
            </p>
            {/* Fade-gradient на свёрнутом тексте */}
            {!descExpanded && card.description.length > 200 && (
              <div
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: "20px",
                  background: "linear-gradient(transparent, rgba(30, 31, 34, 0.9))",
                  pointerEvents: "none",
                }}
              />
            )}
          </div>
        )}

        {/* Исполнитель */}
        {assigneeName && (
          <div
            className="flex items-center"
            style={{ gap: "6px", marginTop: "10px" }}
          >
            <User style={{ width: "13px", height: "13px", color: "var(--color-primary)", opacity: 0.7 }} />
            <span className="text-xs text-primary/70">{assigneeName}</span>
          </div>
        )}
      </div>
    </div>
  );
}
