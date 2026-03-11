/**
 * Полноэкранный overlay настроек категории
 *
 * Дизайн и структура ПОЛНОСТЬЮ идентичны ChannelSettingsModal:
 * sidebar с табами + основной контент.
 *
 * Вкладки: Обзор (с rename), Права доступа.
 * RBAC guard: MANAGE_CATEGORIES.
 *
 * @module features/channel/settings/CategorySettingsModal
 */

import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { X, Info, Shield, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/useUIStore";
import { useHasPermission } from "@/hooks/usePermissions";
import { useServerDetails } from "@/hooks/useServers";
import { useDeleteCategory, useRenameCategory } from "@/hooks/useCategories";
import { Permissions } from "@/types/permissions";
import { CategoryPermissionOverwrites } from "./CategoryPermissionOverwrites";
import { UnsavedChangesBar } from "@/components/UnsavedChangesBar";

/** Вкладки настроек категории */
type CategoryTab = "overview" | "permissions";

/**
 * Полноэкранный overlay настроек категории.
 *
 * Структура и стили ПОЛНОСТЬЮ идентичны ChannelSettingsModal.
 * Доступен только при наличии MANAGE_CATEGORIES.
 */
export function CategorySettingsModal() {
  const { serverId } = useParams<{ serverId: string }>();
  const isOpen = useUIStore((s) => s.isCategorySettingsOpen);
  const categoryId = useUIStore((s) => s.categorySettingsId);
  const close = useUIStore((s) => s.closeCategorySettings);
  const [activeTab, setActiveTab] = useState<CategoryTab>("overview");

  /** RBAC: доступ только с MANAGE_CATEGORIES */
  const canManageCategories = useHasPermission(serverId, Permissions.MANAGE_CATEGORIES);

  /** Данные категории из сервера */
  const { data: serverData } = useServerDetails(serverId);
  const category = serverData?.categories?.find((c) => c.id === categoryId);
  const categoryName = category?.name;

  /** Хуки мутаций */
  const deleteMutation = useDeleteCategory(serverId || "");
  const renameMutation = useRenameCategory(serverId || "");

  /** Локальное состояние rename */
  const [editName, setEditName] = useState("");
  const [hasNameChanges, setHasNameChanges] = useState(false);

  /** Синхронизация имени при открытии */
  useEffect(() => {
    if (categoryName) {
      requestAnimationFrame(() => {
        setEditName(categoryName);
        setHasNameChanges(false);
      });
    }
  }, [categoryName, categoryId]);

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

  if (!isOpen || !categoryId) return null;

  /** RBAC guard */
  if (!canManageCategories) {
    return null;
  }

  /** Обработчик удаления */
  function handleDelete() {
    if (!categoryId) return;
    if (!confirm("Удалить категорию? Каналы будут перемещены в uncategorized.")) return;
    deleteMutation.mutate(categoryId, {
      onSuccess: () => close(),
    });
  }

  /** Обработчик сохранения rename */
  function handleSaveName() {
    if (!categoryId || !editName.trim()) return;
    renameMutation.mutate(
      { categoryId, name: editName.trim() },
      { onSuccess: () => setHasNameChanges(false) }
    );
  }

  /** Обработчик сброса rename */
  function handleResetName() {
    setEditName(categoryName || "");
    setHasNameChanges(false);
  }

  /** Конфигурация вкладок */
  const tabs: {
    id: CategoryTab;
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
            Настройки категории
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

          {/* Разделитель */}
          <div
            className="mx-[4px] my-[4px]"
            style={{ height: "1px", backgroundColor: "rgba(255,255,255,0.06)" }}
          />

          {/* Кнопка удаления */}
          <button
            type="button"
            onClick={handleDelete}
            className={cn(
              "flex items-center gap-[8px] w-full rounded-[4px] cursor-pointer",
              "transition-colors duration-100",
              "text-red-400/70 hover:text-red-400 hover:bg-[rgba(239,68,68,0.08)]"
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
            <Trash2 className="w-[18px] h-[18px] opacity-70" />
            <span>Удалить</span>
          </button>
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
                Обзор категории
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
                  Название категории
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => {
                    setEditName(e.target.value);
                    setHasNameChanges(e.target.value !== categoryName);
                  }}
                  className="w-full bg-[#1e1f22] text-foreground rounded-[4px] outline-none focus:ring-1 focus:ring-[rgba(225,29,143,0.4)]"
                  style={{
                    padding: "10px 12px",
                    fontSize: "14px",
                    border: "none",
                  }}
                  maxLength={100}
                />

                {/* Позиция и ID */}
                <p
                  className="text-muted-foreground"
                  style={{ fontSize: "13px", marginTop: "16px" }}
                >
                  Позиция: <span className="text-foreground/80">{category?.position ?? 0}</span>
                </p>
                <p
                  className="text-muted-foreground"
                  style={{ fontSize: "13px", marginTop: "8px" }}
                >
                  ID: <span className="text-foreground/80">{categoryId}</span>
                </p>
              </div>

              {/* Bar с несохранёнными изменениями */}
              {hasNameChanges && (
                <UnsavedChangesBar
                  visible={true}
                  onSave={handleSaveName}
                  onReset={handleResetName}
                />
              )}
            </div>
          )}
          {activeTab === "permissions" && (
            <CategoryPermissionOverwrites categoryId={categoryId} />
          )}
        </div>
      </div>
    </div>
  );
}
