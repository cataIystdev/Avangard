/**
 * Модалка редактирования карточки Kanban
 *
 * Дизайн идентичен CreateChannelModal/CreateServerModal:
 * - Dialog из shadcn/ui
 * - Glassmorphism, rounded inputs
 * - Full-width кнопки
 *
 * @module features/kanban/CardDetailModal
 */

import { useState } from "react";
import { Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import type { ICard } from "@/types/board";

/** Свойства компонента */
interface CardDetailModalProps {
  /** Данные карточки (null = модалка закрыта) */
  card: ICard | null;
  /** Обработчик закрытия */
  onClose: () => void;
  /** Обработчик сохранения */
  onSave: (cardId: string, updates: { title?: string; description?: string | null; assigneeId?: string | null }) => void;
  /** Обработчик удаления */
  onDelete: (cardId: string) => void;
  /** Карта userId -> username (для выбора исполнителя) */
  userMap?: Map<string, string>;
}

/**
 * Модалка детальной информации и редактирования карточки.
 *
 * Дизайн идентичен CreateServerModal / CreateChannelModal.
 */
export function CardDetailModal({ card, onClose, onSave, onDelete }: CardDetailModalProps) {
  const [title, setTitle] = useState(card?.title ?? "");
  const [description, setDescription] = useState(card?.description ?? "");

  /** Reset state when card changes (using key on Dialog would be ideal, but we track manually) */
  const [prevCardId, setPrevCardId] = useState<string | null>(null);
  if (card && card.id !== prevCardId) {
    setPrevCardId(card.id);
    setTitle(card.title);
    setDescription(card.description ?? "");
  }

  if (!card) return null;

  function handleSave() {
    if (!card) return;
    onSave(card.id, {
      title: title.trim() || card.title,
      description: description.trim() || null,
    });
    onClose();
  }

  function handleDelete() {
    if (!card) return;
    onDelete(card.id);
    onClose();
  }

  return (
    <Dialog open={!!card} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Редактирование карточки</DialogTitle>
          <DialogDescription>Измените заголовок и описание карточки</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col" style={{ gap: "16px", marginTop: "16px" }}>
          {/* Заголовок */}
          <div>
            <label className="text-xs text-muted-foreground/60 uppercase tracking-wider mb-1.5 block">
              Заголовок
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSave()}
              className="w-full bg-[#1e1f22] border border-[#3f4147] rounded-xl text-foreground placeholder:text-muted-foreground/30 outline-none focus:border-primary/40 transition-colors"
              style={{ height: "48px", padding: "0 16px", fontSize: "15px" }}
            />
          </div>

          {/* Описание */}
          <div>
            <label className="text-xs text-muted-foreground/60 uppercase tracking-wider mb-1.5 block">
              Описание
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Добавьте описание задачи..."
              className="w-full bg-[#1e1f22] border border-[#3f4147] rounded-xl text-foreground placeholder:text-muted-foreground/30 outline-none focus:border-primary/40 transition-colors resize-none"
              style={{ padding: "12px 16px", fontSize: "14px" }}
            />
          </div>

          {/* Дата создания */}
          <span className="text-xs text-muted-foreground/40">
            Создана: {new Date(card.createdAt).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" })}
          </span>

          {/* Кнопки — стиль идентичен add-card */}
          <div className="flex gap-2" style={{ marginTop: "8px" }}>
            <button
              onClick={handleDelete}
              className="flex items-center justify-center text-red-400 bg-red-400/10 hover:bg-red-400/20 rounded-xl transition-all cursor-pointer"
              style={{ height: "40px", width: "40px", flexShrink: 0 }}
              title="Удалить карточку"
            >
              <Trash2 style={{ width: "15px", height: "15px" }} />
            </button>
            <button
              onClick={onClose}
              className="flex-1 font-medium text-muted-foreground bg-[#2b2d33] hover:bg-[#35363c] hover:text-foreground rounded-xl transition-all cursor-pointer"
              style={{ height: "40px", fontSize: "14px" }}
            >
              Отмена
            </button>
            <button
              onClick={handleSave}
              className="flex-1 font-semibold text-white bg-primary hover:bg-primary/80 rounded-xl transition-all cursor-pointer"
              style={{ height: "40px", fontSize: "14px" }}
            >
              Сохранить
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
