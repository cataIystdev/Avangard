/**
 * Иконка сервера
 *
 * Круглый элемент с первой буквой названия сервера.
 * При hover плавно переходит от круга к скругленному прямоугольнику.
 * Активный сервер выделяется розовым фоном и индикатором слева.
 *
 * @module features/server/ServerIcon
 */

import { cn } from "@/lib/utils";

/** Свойства компонента ServerIcon */
interface ServerIconProps {
  /** Название сервера (первая буква используется как иконка) */
  name: string;
  /** URL иконки (если загружена) */
  iconUrl?: string | null;
  /** Является ли сервер активным (выбранным) */
  isActive?: boolean;
  /** Обработчик клика */
  onClick?: () => void;
}

/**
 * Иконка сервера в левой панели.
 *
 * Отображает первую букву имени сервера или загруженную иконку.
 * Анимация: круг -> скругленный прямоугольник при hover/active.
 * Активный сервер: розовый фон, белая буква, индикатор слева.
 */
export function ServerIcon({ name, iconUrl, isActive, onClick }: ServerIconProps) {
  return (
    <div className="relative flex items-center justify-center group">
      {/* Индикатор активного сервера (полоска слева) */}
      <div
        className={cn(
          "absolute left-0 w-1 rounded-r-full bg-foreground transition-all duration-300",
          isActive ? "h-10" : "h-0 group-hover:h-5"
        )}
      />

      {/* Иконка сервера */}
      <button
        onClick={onClick}
        className={cn(
          "w-12 h-12 flex items-center justify-center text-sm font-semibold",
          "transition-all duration-300 overflow-hidden",
          isActive
            ? "rounded-2xl bg-primary text-white"
            : "rounded-[24px] bg-[#2b2d33] text-foreground/70 hover:rounded-2xl hover:bg-primary/80 hover:text-white"
        )}
      >
        {iconUrl ? (
          <img src={iconUrl} alt={name} className="w-full h-full object-cover" />
        ) : (
          <span className="select-none uppercase">
            {name.charAt(0)}
          </span>
        )}
      </button>
    </div>
  );
}
