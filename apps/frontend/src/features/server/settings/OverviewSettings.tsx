/**
 * Вкладка "Обзор" настроек сервера
 *
 * Отображает базовую информацию о сервере:
 * название (редактируемое) и иконку.
 *
 * @module features/server/settings/OverviewSettings
 */

import { useState, useEffect } from "react";
import { useServerDetails, useUpdateServer } from "@/hooks/useServers";
import { UnsavedChangesBar } from "@/components/UnsavedChangesBar";

/** Свойства компонента OverviewSettings */
interface OverviewSettingsProps {
  serverId: string;
}

/**
 * Обзорная информация о сервере.
 *
 * Отображает:
 * - Иконку сервера (аватар)
 * - Название сервера (редактируемое)
 * - ID сервера
 * - Статистику (категории, каналы)
 */
export function OverviewSettings({ serverId }: OverviewSettingsProps) {
  const { data: server } = useServerDetails(serverId);
  const updateServer = useUpdateServer(serverId);

  /** Локальное состояние rename */
  const [editName, setEditName] = useState("");
  const [hasChanges, setHasChanges] = useState(false);

  /** Синхронизация имени */
  useEffect(() => {
    if (server?.name) {
      requestAnimationFrame(() => {
        setEditName(server.name);
        setHasChanges(false);
      });
    }
  }, [server?.name]);

  if (!server) return null;

  return (
    <div>
      {/* Заголовок секции */}
      <h2 className="text-xl font-bold text-foreground mb-6">Обзор сервера</h2>

      {/* Информация */}
      <div className="space-y-4">
        {/* Иконка + Название */}
        <div className="flex items-center gap-4">
          {/* Иконка сервера */}
          <div className="w-20 h-20 rounded-2xl bg-[#5865f2] flex items-center justify-center text-white text-2xl font-bold shrink-0">
            {server.iconUrl ? (
              <img
                src={server.iconUrl}
                alt={server.name}
                className="w-full h-full rounded-2xl object-cover"
              />
            ) : (
              server.name.charAt(0).toUpperCase()
            )}
          </div>

          <div className="flex-1">
            {/* Редактируемое название */}
            <label
              className="text-muted-foreground uppercase tracking-wider block"
              style={{ fontSize: "11px", fontWeight: 700, marginBottom: "8px" }}
            >
              Название сервера
            </label>
            <input
              type="text"
              value={editName}
              onChange={(e) => {
                setEditName(e.target.value);
                setHasChanges(e.target.value !== server.name);
              }}
              className="w-full bg-[#1e1f22] text-foreground rounded-[4px] outline-none focus:ring-1 focus:ring-[rgba(225,29,143,0.4)]"
              style={{
                padding: "10px 12px",
                fontSize: "14px",
                border: "none",
              }}
              maxLength={100}
            />
            <p className="text-sm text-muted-foreground mt-2">
              ID: {server.id}
            </p>
          </div>
        </div>

        {/* Bar с несохранёнными изменениями */}
        {hasChanges && (
          <UnsavedChangesBar
            visible={true}
            onSave={() => {
              if (!editName.trim()) return;
              updateServer.mutate(editName.trim(), {
                onSuccess: () => setHasChanges(false),
              });
            }}
            onReset={() => {
              setEditName(server.name);
              setHasChanges(false);
            }}
          />
        )}

        {/* Разделитель */}
        <div className="h-px bg-[#3b3d44] my-6" />

        {/* Дополнительная информация */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-[#2b2d31] rounded-lg p-4">
            <p className="text-xs text-muted-foreground uppercase font-medium tracking-wider">
              Категорий
            </p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {server.categories.length}
            </p>
          </div>
          <div className="bg-[#2b2d31] rounded-lg p-4">
            <p className="text-xs text-muted-foreground uppercase font-medium tracking-wider">
              Каналов
            </p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {server.channels.length}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
