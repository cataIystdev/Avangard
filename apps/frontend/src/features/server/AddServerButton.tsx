/**
 * Кнопка добавления сервера
 *
 * Кнопка "+" с SVG-анимацией вращения и свечения при hover.
 * Используется внизу списка серверов для открытия модалки.
 *
 * @module features/server/AddServerButton
 */

import { useUIStore } from "@/store/useUIStore";
import { cn } from "@/lib/utils";

/**
 * Кнопка для создания нового сервера.
 *
 * SVG иконка "+" с анимациями:
 * - Hover: вращение на 90 градусов, розовое свечение
 * - Переход формы: круг -> скругленный прямоугольник
 */
export function AddServerButton() {
  const openCreateServerModal = useUIStore((s) => s.openCreateServerModal);

  return (
    <div className="relative flex items-center justify-center group">
      <button
        onClick={openCreateServerModal}
        className={cn(
          "w-12 h-12 flex items-center justify-center",
          "rounded-[24px] bg-[#2b2d33] text-primary",
          "transition-all duration-300",
          "hover:rounded-2xl hover:bg-primary hover:text-white",
          "group"
        )}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-transform duration-300 group-hover:rotate-90"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>
    </div>
  );
}
