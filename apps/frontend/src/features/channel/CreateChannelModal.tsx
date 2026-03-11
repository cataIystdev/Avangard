/**
 * Модальное окно создания канала
 *
 * Форма с полями: название канала, тип (TEXT/VOICE).
 * При успехе: инвалидация кэша деталей сервера, закрытие.
 *
 * Стилизация соответствует страницам авторизации:
 * glassmorphism, розовый акцент, кнопки во всю ширину.
 *
 * @module features/channel/CreateChannelModal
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Hash, Volume2 } from "lucide-react";
import { useUIStore } from "@/store/useUIStore";
import { useCreateChannel } from "@/hooks/useCreateChannel";
import { useServerDetails } from "@/hooks/useServers";
import { useWebSocket } from "@/hooks/useWebSocket";
import type { ChannelType } from "@/types";

/**
 * Модалка создания канала на текущем сервере.
 *
 * Содержит: инпут названия, Select типа канала (TEXT/VOICE),
 * и две кнопки во всю ширину.
 */
export function CreateChannelModal() {
  const { serverId } = useParams<{ serverId: string }>();
  const isOpen = useUIStore((s) => s.isCreateChannelModalOpen);
  const closeModal = useUIStore((s) => s.closeCreateChannelModal);
  const { reconnect } = useWebSocket();

  const [name, setName] = useState("");
  const [type, setType] = useState<ChannelType>("TEXT");
  const [categoryId, setCategoryId] = useState<string>("none");
  const [error, setError] = useState<string | null>(null);

  /** Данные сервера для списка категорий */
  const { data: server } = useServerDetails(serverId);

  const mutation = useCreateChannel(serverId || "", {
    onSuccess: () => {
      setName("");
      setType("TEXT");
      setCategoryId("none");
      setError(null);
      closeModal();
      /** Переподключение WS для подписки на новый канал */
      reconnect();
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
      setError("Введите название канала");
      return;
    }
    if (!serverId) {
      setError("Сервер не выбран");
      return;
    }
    setError(null);
    mutation.mutate({
      name: trimmed,
      type,
      ...(categoryId !== "none" ? { categoryId } : {}),
    });
  }

  /** Обработчик закрытия */
  function handleOpenChange(open: boolean) {
    if (!open) {
      setName("");
      setType("TEXT");
      setCategoryId("none");
      setError(null);
      closeModal();
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl">Создать канал</DialogTitle>
          <DialogDescription>
            Создайте текстовый или голосовой канал на сервере.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" style={{ marginTop: '24px' }}>
          {/* Тип канала */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">
              Тип канала
            </label>
            <Select
              value={type}
              onValueChange={(val) => setType(val as ChannelType)}
            >
              <SelectTrigger className="h-12 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TEXT">
                  <div className="flex items-center gap-2">
                    <Hash className="w-4 h-4" />
                    <span>Текстовый</span>
                  </div>
                </SelectItem>
                <SelectItem value="VOICE">
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4" />
                    <span>Голосовой</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Название */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="channel-name"
              className="text-xs font-semibold uppercase text-muted-foreground tracking-wider"
            >
              Название канала
            </label>
            <input
              id="channel-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={type === "TEXT" ? "новый-канал" : "Голосовой канал"}
              maxLength={100}
              autoFocus
              className="w-full h-12 px-4 rounded-xl bg-[#1e1f22] border border-border text-foreground text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
            />
          </div>

          {/* Категория */}
          {server?.categories && server.categories.length > 0 && (
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">
                Категория
              </label>
              <Select
                value={categoryId}
                onValueChange={setCategoryId}
              >
                <SelectTrigger className="h-12 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Без категории</SelectItem>
                  {server.categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Ошибка */}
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
              {mutation.isPending ? "Создание..." : "Создать канал"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
