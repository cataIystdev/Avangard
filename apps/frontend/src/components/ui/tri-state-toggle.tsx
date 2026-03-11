/**
 * Трёхпозиционный переключатель прав (TriStateToggle)
 *
 * Используется в настройках переопределений прав канала.
 * 3 состояния:
 * - DENY: красный крестик (запретить)
 * - DEFAULT: серый квадрат (по умолчанию, наследовать)
 * - ALLOW: акцентная галочка (разрешить)
 *
 * Циклическое переключение: DEFAULT -> ALLOW -> DENY -> DEFAULT
 *
 * @module components/ui/tri-state-toggle
 */

import { cn } from "@/lib/utils";
import type { TriState } from "@/types/permissions";

/** Свойства компонента TriStateToggle */
interface TriStateToggleProps {
  /** Текущее состояние */
  value: TriState;
  /** Обработчик изменения состояния */
  onChange: (value: TriState) => void;
  /** Отключение компонента */
  disabled?: boolean;
}

/**
 * Порядок переключения состояний по клику.
 */
const CYCLE: Record<TriState, TriState> = {
  DEFAULT: "ALLOW",
  ALLOW: "DENY",
  DENY: "DEFAULT",
};

/**
 * Трёхпозиционный переключатель прав.
 *
 * Отображает визуальное состояние:
 * - DENY: красный фон, крестик
 * - DEFAULT: тёмный фон, квадрат-слэш
 * - ALLOW: акцентный фон, галочка
 */
export function TriStateToggle({ value, onChange, disabled }: TriStateToggleProps) {
  function handleClick() {
    if (disabled) return;
    onChange(CYCLE[value]);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      className={cn(
        "w-10 h-10 rounded-md flex items-center justify-center transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        disabled && "opacity-50 cursor-not-allowed",
        !disabled && "cursor-pointer",
        value === "DENY" && "bg-red-500/20 hover:bg-red-500/30",
        value === "DEFAULT" && "bg-[#4e5058]/30 hover:bg-[#4e5058]/50",
        value === "ALLOW" && "bg-primary/20 hover:bg-primary/30"
      )}
      title={
        value === "DENY"
          ? "Запрещено"
          : value === "ALLOW"
            ? "Разрешено"
            : "По умолчанию"
      }
    >
      {value === "DENY" && (
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          className="text-red-400 transition-transform duration-150"
        >
          <path
            d="M4.5 4.5L13.5 13.5M13.5 4.5L4.5 13.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      )}
      {value === "DEFAULT" && (
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          className="text-[#72767d] transition-transform duration-150"
        >
          <path
            d="M4.5 9L13.5 9"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      )}
      {value === "ALLOW" && (
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          className="text-primary transition-transform duration-150"
        >
          <path
            d="M4.5 9L7.5 12L13.5 6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}
