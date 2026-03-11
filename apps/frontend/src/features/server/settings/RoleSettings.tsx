/**
 * Вкладка "Роли" настроек сервера -- главный контейнер
 *
 * Split layout:
 * - Слева: список ролей с DnD сортировкой (RoleList)
 * - Справа: редактор выбранной роли (RoleEditor)
 *
 * @module features/server/settings/RoleSettings
 */

import { useState } from "react";
import { useRoles } from "@/hooks/useRoles";
import { RoleList } from "./RoleList";
import { RoleEditor } from "./RoleEditor";

/** Свойства компонента RoleSettings */
interface RoleSettingsProps {
  serverId: string;
}

/**
 * Контейнер управления ролями.
 *
 * Split layout с адаптивной шириной:
 * - Список ролей: 220px фиксированная ширина
 * - Редактор: оставшееся пространство
 *
 * При выборе роли из списка правая панель обновляется.
 */
export function RoleSettings({ serverId }: RoleSettingsProps) {
  const { data: roles, isLoading } = useRoles(serverId);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);

  /** Выбранная роль из кэша */
  const selectedRole = roles?.find((r) => r.id === selectedRoleId) ?? null;

  /** При первой загрузке -- автоматически выбрать первую роль (не @everyone) */
  if (roles && roles.length > 0 && !selectedRoleId) {
    const firstNonEveryone = roles.find((r) => r.position > 0);
    if (firstNonEveryone) {
      setSelectedRoleId(firstNonEveryone.id);
    } else {
      setSelectedRoleId(roles[0].id);
    }
  }

  if (isLoading) {
    return (
      <div className="flex gap-6">
        <div className="w-[220px] space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 bg-[#2b2d31] rounded-[4px] animate-pulse" />
          ))}
        </div>
        <div className="flex-1 space-y-4">
          <div className="h-8 w-48 bg-[#2b2d31] rounded animate-pulse" />
          <div className="h-32 bg-[#2b2d31] rounded animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Заголовок */}
      <div style={{ marginBottom: "20px" }}>
        <h2
          className="text-foreground"
          style={{ fontSize: "20px", fontWeight: 600, lineHeight: "24px" }}
        >
          Роли
        </h2>
        <p
          className="text-muted-foreground"
          style={{ fontSize: "13px", lineHeight: "18px", marginTop: "4px" }}
        >
          Используйте роли для организации участников и настройки прав доступа
        </p>
      </div>

      {/* Split layout */}
      <div className="flex" style={{ gap: "24px" }}>
        {/* Список ролей (слева) */}
        <RoleList
          serverId={serverId}
          roles={roles ?? []}
          selectedRoleId={selectedRoleId}
          onSelectRole={setSelectedRoleId}
        />

        {/* Разделитель */}
        <div style={{ width: "1px", backgroundColor: "rgba(255,255,255,0.06)", flexShrink: 0 }} />

        {/* Редактор роли (справа) */}
        <div className="flex-1 min-w-0">
          {selectedRole ? (
            <RoleEditor
              key={selectedRole.id}
              serverId={serverId}
              role={selectedRole}
            />
          ) : (
            <div
              className="flex items-center justify-center text-muted-foreground"
              style={{ height: "200px", fontSize: "14px" }}
            >
              Выберите роль для редактирования
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
