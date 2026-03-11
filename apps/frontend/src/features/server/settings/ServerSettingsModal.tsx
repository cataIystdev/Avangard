/**
 * Модальное окно настроек сервера (ServerSettingsModal)
 *
 * Полноэкранный overlay с tab-навигацией:
 * - Обзор: базовая информация о сервере
 * - Роли: управление RBAC ролями (DnD + редактор)
 * - Участники: таблица участников с назначением ролей
 *
 * Закрывается по Escape или кнопке X.
 *
 * @module features/server/settings/ServerSettingsModal
 */

import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { X, Info, Shield, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/useUIStore";
import { useHasPermission } from "@/hooks/usePermissions";
import { Permissions } from "@/types/permissions";
import { OverviewSettings } from "./OverviewSettings";
import { RoleSettings } from "./RoleSettings";
import { MemberSettings } from "./MemberSettings";

/** Вкладки настроек сервера */
type SettingsTab = "overview" | "roles" | "members";

/**
 * Полноэкранный overlay настроек сервера.
 *
 * Структура:
 * - Тёмный sidebar слева с табами
 * - Основной контент справа (зависит от выбранной вкладки)
 * - Кнопка закрытия в правом верхнем углу
 */
export function ServerSettingsModal() {
  const { serverId } = useParams<{ serverId: string }>();
  const isOpen = useUIStore((s) => s.isServerSettingsOpen);
  const close = useUIStore((s) => s.closeServerSettings);
  const [activeTab, setActiveTab] = useState<SettingsTab>("overview");

  /** Право на управление ролями */
  const canManageRoles = useHasPermission(serverId, Permissions.MANAGE_ROLES);

  /** Закрытие по Escape */
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, close]);

  if (!isOpen || !serverId) return null;

  /** Конфигурация вкладок */
  const tabs: {
    id: SettingsTab;
    label: string;
    icon: React.ReactNode;
    hidden?: boolean;
  }[] = [
    {
      id: "overview",
      label: "Обзор",
      icon: <Info className="w-[18px] h-[18px] opacity-70" />,
    },
    {
      id: "roles",
      label: "Роли",
      icon: <Shield className="w-[18px] h-[18px] opacity-70" />,
      hidden: !canManageRoles,
    },
    {
      id: "members",
      label: "Участники",
      icon: <Users className="w-[18px] h-[18px] opacity-70" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Sidebar навигации */}
      <div
        className="flex flex-col"
        style={{
          width: "218px",
          minWidth: "218px",
          backgroundColor: "#2b2d31",
        }}
      >
        {/* Заголовок sidebar */}
        <div style={{ padding: "26px 10px 6px 10px" }}>
          <p
            className="text-muted-foreground uppercase tracking-wider"
            style={{ fontSize: "11px", fontWeight: 700, lineHeight: "16px" }}
          >
            Настройки сервера
          </p>
        </div>

        {/* Разделитель */}
        <div
          className="mx-[10px] mb-[2px]"
          style={{ height: "1px", backgroundColor: "rgba(255,255,255,0.06)" }}
        />

        {/* Вкладки */}
        <nav className="flex-1 px-[6px] py-[4px]">
          {tabs
            .filter((t) => !t.hidden)
            .map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-[8px] w-full rounded-[4px] cursor-pointer",
                  "transition-colors duration-100",
                  activeTab === tab.id
                    ? "bg-[#404249] text-white"
                    : "text-[#b5bac1] hover:bg-[#35363c]/70 hover:text-[#dbdee1]"
                )}
                style={{
                  height: "33px",
                  padding: "0 10px",
                  fontSize: "15px",
                  lineHeight: "20px",
                  fontWeight: 500,
                  marginBottom: "2px",
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
        </nav>
      </div>

      {/* Основной контент */}
      <div
        className="flex-1 overflow-y-auto relative"
        style={{ backgroundColor: "#313338" }}
      >
        {/* Кнопка закрытия */}
        <div
          className="absolute z-10"
          style={{ top: "20px", right: "20px" }}
        >
          <button
            type="button"
            onClick={close}
            className="group flex flex-col items-center gap-[4px] cursor-pointer"
          >
            <div
              className={cn(
                "flex items-center justify-center rounded-full",
                "border-2 border-[#72767d] text-[#72767d]",
                "group-hover:border-[#dbdee1] group-hover:text-[#dbdee1]",
                "transition-colors duration-150"
              )}
              style={{ width: "36px", height: "36px" }}
            >
              <X className="w-[18px] h-[18px]" />
            </div>
            <span
              className="text-[#72767d] group-hover:text-[#dbdee1] transition-colors duration-150"
              style={{ fontSize: "13px", fontWeight: 600 }}
            >
              ESC
            </span>
          </button>
        </div>

        {/* Контент вкладки */}
        <div style={{ maxWidth: "740px", margin: "0 auto", padding: "60px 40px 80px 40px" }}>
          {activeTab === "overview" && <OverviewSettings serverId={serverId} />}
          {activeTab === "roles" && <RoleSettings serverId={serverId} />}
          {activeTab === "members" && <MemberSettings serverId={serverId} />}
        </div>
      </div>
    </div>
  );
}
