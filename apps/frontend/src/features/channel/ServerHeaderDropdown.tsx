/**
 * Выпадающее меню заголовка сервера (ServerHeaderDropdown)
 *
 * Отображается в ChannelSidebar вместо статического заголовка.
 * По клику открывает dropdown с опциями:
 * - Настройки сервера
 * - Пригласить участников
 *
 * @module features/channel/ServerHeaderDropdown
 */

import { useState, useRef, useEffect } from "react";
import { Settings, UserPlus, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Свойства компонента ServerHeaderDropdown */
interface ServerHeaderDropdownProps {
  /** Название сервера */
  serverName: string;
  /** Открытие настроек сервера */
  onOpenSettings: () => void;
  /** Открытие модалки приглашения */
  onOpenInvite: () => void;
}

/**
 * Заголовок сервера с выпадающим меню.
 *
 * При клике на заголовок: открывает dropdown.
 * При повторном клике или клике вне меню: закрывает.
 * Escape также закрывает dropdown.
 */
export function ServerHeaderDropdown({
  serverName,
  onOpenSettings,
  onOpenInvite,
}: ServerHeaderDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  /** Закрытие при клике вне dropdown */
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  /** Закрытие по Escape */
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setIsOpen(false);
    }

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
    }
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen]);

  function handleItemClick(callback: () => void) {
    setIsOpen(false);
    callback();
  }

  return (
    <div ref={dropdownRef} className="relative shrink-0">
      {/* Кнопка-заголовок */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center justify-between w-full cursor-pointer",
          "shadow-[0_1px_0_0_rgba(0,0,0,0.2),0_1.5px_0_0_rgba(0,0,0,0.05),0_2px_0_0_rgba(0,0,0,0.025)]",
          "transition-colors duration-150",
          isOpen ? "bg-[#35363c]" : "hover:bg-[#35363c]/50"
        )}
        style={{ height: "48px", padding: "0 16px" }}
      >
        <h2
          className="font-semibold text-foreground truncate"
          style={{ fontSize: "15px", lineHeight: "20px" }}
        >
          {serverName}
        </h2>
        {isOpen ? (
          <X className="w-[18px] h-[18px] text-muted-foreground shrink-0 ml-1" />
        ) : (
          <ChevronDown className="w-[18px] h-[18px] text-muted-foreground shrink-0 ml-1" />
        )}
      </button>

      {/* Dropdown меню */}
      {isOpen && (
        <div
          className="absolute z-50"
          style={{
            top: "52px",
            left: "8px",
            right: "8px",
          }}
        >
          <div
            className="rounded-[4px] py-[6px] px-[6px]"
            style={{
              backgroundColor: "#111214",
              boxShadow: "0 8px 24px rgba(0,0,0,0.36)",
            }}
          >
            {/* Настройки сервера */}
            <button
              type="button"
              onClick={() => handleItemClick(onOpenSettings)}
              className={cn(
                "flex items-center w-full gap-[8px] rounded-[2px] cursor-pointer",
                "text-[#b5bac1] hover:bg-primary hover:text-white",
                "transition-colors duration-75"
              )}
              style={{ padding: "6px 8px", fontSize: "14px", lineHeight: "18px" }}
            >
              <Settings className="w-[18px] h-[18px] shrink-0 opacity-80" />
              <span className="font-medium">Настройки сервера</span>
            </button>

            {/* Разделитель */}
            <div
              className="mx-[8px] my-[4px]"
              style={{ height: "1px", backgroundColor: "rgba(255,255,255,0.06)" }}
            />

            {/* Пригласить */}
            <button
              type="button"
              onClick={() => handleItemClick(onOpenInvite)}
              className={cn(
                "flex items-center w-full gap-[8px] rounded-[2px] cursor-pointer",
                "text-primary hover:bg-primary hover:text-white",
                "transition-colors duration-75"
              )}
              style={{ padding: "6px 8px", fontSize: "14px", lineHeight: "18px" }}
            >
              <UserPlus className="w-[18px] h-[18px] shrink-0 opacity-80" />
              <span className="font-medium">Пригласить</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
