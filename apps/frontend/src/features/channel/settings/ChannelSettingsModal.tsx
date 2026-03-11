/**
 * Модальное окно настроек канала (ChannelSettingsModal)
 *
 * Полноэкранный overlay для управления настройками канала:
 * - Обзор: базовая информация о канале
 * - Права доступа: матрица переопределений (overwrites)
 *
 * Дизайн идентичен ServerSettingsModal.
 * Доступен только пользователям с MANAGE_CHANNELS.
 *
 * @module features/channel/settings/ChannelSettingsModal
 */

import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { X, Info, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/useUIStore";
import { useHasPermission } from "@/hooks/usePermissions";
import { useServerDetails, useRenameChannel } from "@/hooks/useServers";
import { Permissions } from "@/types/permissions";
import { PermissionOverwrites } from "./PermissionOverwrites";
import { UnsavedChangesBar } from "@/components/UnsavedChangesBar";

/** Вкладки настроек канала */
type ChannelTab = "overview" | "permissions";

/**
 * Полноэкранный overlay настроек канала.
 *
 * Дизайн и структура идентичны ServerSettingsModal:
 * Sidebar с табами + основной контент.
 * Доступен только при наличии MANAGE_CHANNELS.
 */
export function ChannelSettingsModal() {
  const { serverId } = useParams<{ serverId: string }>();
  const isOpen = useUIStore((s) => s.isChannelSettingsOpen);
  const channelId = useUIStore((s) => s.channelSettingsId);
  const close = useUIStore((s) => s.closeChannelSettings);
  const [activeTab, setActiveTab] = useState<ChannelTab>("overview");

  /** RBAC: доступ только с MANAGE_CHANNELS */
  const canManageChannels = useHasPermission(serverId, Permissions.MANAGE_CHANNELS);

  /** Определение типа канала из данных сервера */
  const { data: serverData } = useServerDetails(serverId);
  const channel = serverData?.channels?.find((ch) => ch.id === channelId);
  const channelType = (channel?.type ?? "TEXT") as "TEXT" | "VOICE";
  const channelName = channel?.name;

  /** Хук rename */
  const renameMutation = useRenameChannel(serverId || "");

  /** Локальное состояние rename */
  const [editName, setEditName] = useState("");
  const [hasNameChanges, setHasNameChanges] = useState(false);

  /** Синхронизация имени */
  useEffect(() => {
    if (channelName) {
      requestAnimationFrame(() => {
        setEditName(channelName);
        setHasNameChanges(false);
      });
    }
  }, [channelName, channelId]);

  /** Закрытие по Escape и блокировка скролла */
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

  if (!isOpen || !channelId) return null;

  /** RBAC guard: нет прав — закрываем */
  if (!canManageChannels) {
    return null;
  }

  /** Конфигурация вкладок */
  const tabs: {
    id: ChannelTab;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: "overview",
      label: "Обзор",
      icon: <Info className="w-[18px] h-[18px] opacity-70" />,
    },
    {
      id: "permissions",
      label: "Права доступа",
      icon: <Shield className="w-[18px] h-[18px] opacity-70" />,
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
            Настройки канала
          </p>
        </div>

        {/* Разделитель */}
        <div
          className="mx-[10px] mb-[2px]"
          style={{ height: "1px", backgroundColor: "rgba(255,255,255,0.06)" }}
        />

        {/* Вкладки */}
        <nav className="flex-1 px-[6px] py-[4px]">
          {tabs.map((tab) => (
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
          {activeTab === "overview" && (
            <div>
              <h2
                className="text-foreground"
                style={{ fontSize: "20px", fontWeight: 600, marginBottom: "20px" }}
              >
                Обзор канала
              </h2>
              <div
                className="rounded-[8px]"
                style={{
                  backgroundColor: "#2b2d31",
                  padding: "16px 20px",
                }}
              >
                {/* Редактируемое название */}
                <label
                  className="text-muted-foreground uppercase tracking-wider block"
                  style={{ fontSize: "11px", fontWeight: 700, marginBottom: "8px" }}
                >
                  Название канала
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => {
                    setEditName(e.target.value);
                    setHasNameChanges(e.target.value !== channelName);
                  }}
                  className="w-full bg-[#1e1f22] text-foreground rounded-[4px] outline-none focus:ring-1 focus:ring-[rgba(225,29,143,0.4)]"
                  style={{
                    padding: "10px 12px",
                    fontSize: "14px",
                    border: "none",
                  }}
                  maxLength={100}
                />

                <p
                  className="text-muted-foreground"
                  style={{ fontSize: "13px", marginTop: "16px" }}
                >
                  Тип: <span className="text-foreground/80">{channelType === "VOICE" ? "Голосовой" : "Текстовый"}</span>
                </p>
                <p
                  className="text-muted-foreground"
                  style={{ fontSize: "13px", marginTop: "8px" }}
                >
                  ID: <span className="text-foreground/80">{channelId}</span>
                </p>
              </div>

              {/* Bar с несохранёнными изменениями */}
              {hasNameChanges && (
                <UnsavedChangesBar
                  visible={true}
                  onSave={() => {
                    if (!channelId || !editName.trim()) return;
                    renameMutation.mutate(
                      { channelId, name: editName.trim() },
                      { onSuccess: () => setHasNameChanges(false) }
                    );
                  }}
                  onReset={() => {
                    setEditName(channelName || "");
                    setHasNameChanges(false);
                  }}
                />
              )}
            </div>
          )}
          {activeTab === "permissions" && (
            <PermissionOverwrites channelId={channelId} channelType={channelType} />
          )}
        </div>
      </div>
    </div>
  );
}
