/**
 * Модальное окно создания категории
 *
 * Форма с полем названия категории.
 * При успехе: инвалидация кэша деталей сервера, закрытие.
 *
 * Стилизация идентична CreateChannelModal:
 * glassmorphism, розовый акцент, кнопки во всю ширину.
 *
 * @module features/channel/CreateCategoryModal
 */

import { useState } from "react";
import { useParams } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { FolderPlus } from "lucide-react";
import { useUIStore } from "@/store/useUIStore";
import { useCreateCategory } from "@/hooks/useCategories";

/**
 * Модалка создания категории на текущем сервере.
 *
 * Содержит: инпут названия и две кнопки во всю ширину.
 */
export function CreateCategoryModal() {
  const { serverId } = useParams<{ serverId: string }>();
  const isOpen = useUIStore((s) => s.isCreateCategoryModalOpen);
  const closeModal = useUIStore((s) => s.closeCreateCategoryModal);

  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useCreateCategory(serverId || "");

  /** Обработчик отправки формы */
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Введите название категории");
      return;
    }
    if (!serverId) {
      setError("Сервер не выбран");
      return;
    }
    setError(null);
    mutation.mutate(trimmed, {
      onSuccess: () => {
        setName("");
        setError(null);
        closeModal();
      },
      onError: (err) => {
        setError(err.message);
      },
    });
  }

  /** Обработчик закрытия */
  function handleOpenChange(open: boolean) {
    if (!open) {
      setName("");
      setError(null);
      closeModal();
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl">Создать категорию</DialogTitle>
          <DialogDescription>
            Создайте категорию для группировки каналов.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" style={{ marginTop: '24px' }}>
          {/* Иконка */}
          <div className="flex items-center gap-3 text-muted-foreground" style={{ marginBottom: '4px' }}>
            <FolderPlus style={{ width: '20px', height: '20px', opacity: 0.6 }} />
            <span className="text-sm">Категория группирует каналы в боковой панели</span>
          </div>

          {/* Название */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="category-name"
              className="text-xs font-semibold uppercase text-muted-foreground tracking-wider"
            >
              Название категории
            </label>
            <input
              id="category-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Новая категория"
              maxLength={100}
              autoFocus
              className="w-full h-12 px-4 rounded-xl bg-[#1e1f22] border border-border text-foreground text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
            />
          </div>

          {/* Ошибка */}
          {error && (
            <p className="text-xs text-red-400">{error}</p>
          )}

          {/* Кнопки */}
          <div className="flex gap-3" style={{ paddingTop: '4px' }}>
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="flex-1 h-11 text-sm font-medium rounded-xl bg-[#2b2d33] text-muted-foreground hover:bg-[#35363c] hover:text-foreground transition-all"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1 h-11 text-sm font-semibold rounded-xl bg-primary text-white hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-[0_0_20px_rgba(225,29,143,0.25)] hover:shadow-[0_0_30px_rgba(225,29,143,0.4)]"
            >
              {mutation.isPending ? "Создание..." : "Создать категорию"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
