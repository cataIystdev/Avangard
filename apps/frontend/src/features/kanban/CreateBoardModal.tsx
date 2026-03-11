/**
 * Модальное окно создания Kanban-доски
 *
 * Стилизация идентична CreateServerModal и CreateChannelModal:
 * glassmorphism, розовый акцент, кнопки во всю ширину.
 *
 * @module features/kanban/CreateBoardModal
 */

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

/** Свойства компонента */
interface CreateBoardModalProps {
  /** Открыта ли модалка */
  isOpen: boolean;
  /** Закрытие модалки */
  onClose: () => void;
  /** Создание доски по имени */
  onCreate: (name: string) => void;
}

/**
 * Модалка создания Kanban-доски.
 *
 * Содержит: инпут названия и две кнопки во всю ширину (Отмена / Создать).
 * Дизайн идентичен CreateServerModal и CreateChannelModal.
 */
export function CreateBoardModal({ isOpen, onClose, onCreate }: CreateBoardModalProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  /** Обработчик отправки формы */
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Введите название доски");
      return;
    }
    setError(null);
    onCreate(trimmed);
    setName("");
    onClose();
  }

  /** Обработчик закрытия (сброс состояния) */
  function handleOpenChange(open: boolean) {
    if (!open) {
      setName("");
      setError(null);
      onClose();
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl">Создать доску</DialogTitle>
          <DialogDescription>
            Дайте вашей Kanban-доске имя. Вы всегда можете изменить его позже.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" style={{ marginTop: '24px' }}>
          <div className="flex flex-col gap-2">
            <label
              htmlFor="board-name"
              className="text-xs font-semibold uppercase text-muted-foreground tracking-wider"
            >
              Название доски
            </label>
            <input
              id="board-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Моя доска"
              maxLength={100}
              autoFocus
              className="w-full h-12 px-4 rounded-xl bg-[#1e1f22] border border-border text-foreground text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
            />
          </div>

          {/* Сообщение об ошибке */}
          {error && (
            <p className="text-xs text-red-400">{error}</p>
          )}

          {/* Кнопки в один ряд, во всю ширину */}
          <div className="flex gap-3" style={{ paddingTop: '4px' }}>
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="flex-1 h-11 text-sm font-medium rounded-xl bg-[#2b2d33] text-muted-foreground hover:bg-[#35363c] hover:text-foreground transition-all cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="flex-1 h-11 text-sm font-semibold rounded-xl bg-primary text-white hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-[0_0_20px_rgba(225,29,143,0.25)] hover:shadow-[0_0_30px_rgba(225,29,143,0.4)] cursor-pointer"
            >
              Создать доску
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
