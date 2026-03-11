/**
 * Модальное окно создания сервера
 *
 * Форма с единственным полем -- название сервера.
 * При успехе: инвалидация кэша серверов, редирект, закрытие.
 *
 * Стилизация соответствует страницам авторизации:
 * glassmorphism-карточка, розовый акцент, крупные кнопки.
 *
 * @module features/server/CreateServerModal
 */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useUIStore } from "@/store/useUIStore";
import { useCreateServer } from "@/hooks/useCreateServer";

/**
 * Модалка создания сервера.
 *
 * Содержит форму с инпутом названия и две кнопки во всю ширину.
 * При отправке вызывается мутация createServer.
 * При успехе -- навигация к /channels/:newServerId.
 */
export function CreateServerModal() {
  const isOpen = useUIStore((s) => s.isCreateServerModalOpen);
  const closeModal = useUIStore((s) => s.closeCreateServerModal);
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useCreateServer({
    onSuccess: (server) => {
      setName("");
      setError(null);
      closeModal();
      navigate(`/channels/${server.id}`);
    },
    onError: (err) => {
      setError(err.message);
    },
  });

  /** Обработчик отправки формы */
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Введите название сервера");
      return;
    }
    setError(null);
    mutation.mutate({ name: trimmed });
  }

  /** Обработчик закрытия (сброс состояния) */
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
          <DialogTitle className="text-xl">Создать сервер</DialogTitle>
          <DialogDescription>
            Дайте вашему серверу имя. Вы всегда можете изменить его позже.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" style={{ marginTop: '24px' }}>
          <div className="flex flex-col gap-2">
            <label
              htmlFor="server-name"
              className="text-xs font-semibold uppercase text-muted-foreground tracking-wider"
            >
              Название сервера
            </label>
            <input
              id="server-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Мой сервер"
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
              className="flex-1 h-11 text-sm font-medium rounded-xl bg-[#2b2d33] text-muted-foreground hover:bg-[#35363c] hover:text-foreground transition-all"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1 h-11 text-sm font-semibold rounded-xl bg-primary text-white hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-[0_0_20px_rgba(225,29,143,0.25)] hover:shadow-[0_0_30px_rgba(225,29,143,0.4)]"
            >
              {mutation.isPending ? "Создание..." : "Создать"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
