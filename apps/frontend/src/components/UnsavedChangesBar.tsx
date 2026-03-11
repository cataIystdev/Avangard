/**
 * Плашка несохраненных изменений (UnsavedChangesBar)
 *
 * Всплывает снизу экрана при наличии изменений.
 * Содержит кнопки "Сбросить" и "Сохранить изменения".
 * Анимация: slide-up с пружинным easing.
 *
 * @module components/UnsavedChangesBar
 */

import { cn } from "@/lib/utils";

/** Свойства компонента UnsavedChangesBar */
interface UnsavedChangesBarProps {
  /** Флаг отображения плашки */
  visible: boolean;
  /** Обработчик сброса изменений */
  onReset: () => void;
  /** Обработчик сохранения */
  onSave: () => void;
  /** Состояние загрузки (блокирует кнопки) */
  isSaving?: boolean;
}

/**
 * Плашка предупреждения о несохраненных изменениях.
 *
 * Фиксированная по центру внизу экрана с отступом от нижнего края.
 * Увеличенные кнопки-прямоугольники, стиль как у модалок/kanban.
 */
export function UnsavedChangesBar({
  visible,
  onReset,
  onSave,
  isSaving = false,
}: UnsavedChangesBarProps) {
  return (
    <div
      className={cn(
        "fixed z-[60] left-1/2 -translate-x-1/2",
        "flex items-center justify-between",
        "rounded-lg",
        "bg-[#111214]/95 backdrop-blur-md",
        "shadow-[0_-4px_32px_rgba(0,0,0,0.5)]",
        "border border-[rgba(255,255,255,0.06)]",
        "transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
        visible
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "translate-y-[120%] opacity-0 pointer-events-none"
      )}
      style={{
        bottom: "28px",
        width: "min(720px, calc(100vw - 40px))",
        padding: "16px 24px",
      }}
    >
      {/* Текст предупреждения */}
      <p
        className="text-foreground font-medium"
        style={{ fontSize: "15px", lineHeight: "20px" }}
      >
        Осторожно — есть несохранённые изменения!
      </p>

      {/* Действия */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onReset}
          disabled={isSaving}
          className={cn(
            "font-medium rounded-[4px] transition-colors duration-150",
            "text-[#b5bac1] hover:text-white hover:underline",
            "disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          )}
          style={{ padding: "8px 16px", fontSize: "14px", lineHeight: "20px" }}
        >
          Сбросить
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={isSaving}
          className={cn(
            "font-semibold rounded-[4px] transition-all duration-150",
            "bg-primary hover:bg-primary-hover text-white",
            "disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          )}
          style={{ padding: "8px 24px", fontSize: "14px", lineHeight: "20px" }}
        >
          {isSaving ? "Сохранение..." : "Сохранить изменения"}
        </button>
      </div>
    </div>
  );
}
