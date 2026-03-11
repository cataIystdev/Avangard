/**
 * Редактор роли (RoleEditor)
 *
 * Форма редактирования выбранной роли:
 * - name (текстовое поле)
 * - color (ColorPicker)
 * - isHoisted (Switch)
 * - Секция "Права доступа" -- полный список прав с Switch
 *
 * Поддерживает UnsavedChangesBar: изменения отслеживаются локально,
 * при сохранении отправляется PATCH-запрос, при сбросе -- откат.
 *
 * @module features/server/settings/RoleEditor
 */

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { ColorPicker } from "@/components/ColorPicker";
import { UnsavedChangesBar } from "@/components/UnsavedChangesBar";
import { useUpdateRole, useDeleteRole } from "@/hooks/useRoles";
import {
  PERMISSION_LIST,
  PERMISSION_GROUP_LABELS,
  type PermissionGroup,
} from "@/types/permissions";
import { hasPermission, addPermission, removePermission } from "@/utils/permissionUtils";
import type { IRole } from "@/types";

/** Свойства компонента RoleEditor */
interface RoleEditorProps {
  serverId: string;
  role: IRole;
}

/** Локальное состояние формы редактирования */
interface RoleFormState {
  name: string;
  color: string;
  isHoisted: boolean;
  permissions: string;
}

/**
 * Редактор выбранной роли.
 *
 * Управляет локальной копией данных роли. При изменении
 * сравнивает с оригиналом для обнаружения несохраненных изменений.
 */
export function RoleEditor({ serverId, role }: RoleEditorProps) {
  const updateRole = useUpdateRole(serverId);
  const deleteRole = useDeleteRole(serverId);

  /** Локальное состояние формы */
  const [form, setForm] = useState<RoleFormState>({
    name: role.name,
    color: role.color,
    isHoisted: role.isHoisted,
    permissions: role.permissions,
  });

  /** Проверка наличия изменений */
  const hasChanges =
    form.name !== role.name ||
    form.color !== role.color ||
    form.isHoisted !== role.isHoisted ||
    form.permissions !== role.permissions;

  /** Сохранение изменений */
  function handleSave() {
    updateRole.mutate({
      roleId: role.id,
      data: {
        name: form.name,
        color: form.color,
        isHoisted: form.isHoisted,
        permissions: form.permissions,
      },
    });
  }

  /** Сброс к оригинальным значениям */
  function handleReset() {
    setForm({
      name: role.name,
      color: role.color,
      isHoisted: role.isHoisted,
      permissions: role.permissions,
    });
  }

  /** Переключение конкретного бита прав */
  function togglePerm(permBit: bigint) {
    const has = hasPermission(form.permissions, permBit);
    setForm((prev) => ({
      ...prev,
      permissions: has
        ? removePermission(prev.permissions, permBit)
        : addPermission(prev.permissions, permBit),
    }));
  }

  /** Удаление роли */
  function handleDelete() {
    if (role.position === 0) return;
    deleteRole.mutate(role.id);
  }

  /** Группировка прав по секциям */
  const permsByGroup = PERMISSION_LIST.reduce(
    (acc, perm) => {
      if (!acc[perm.group]) acc[perm.group] = [];
      acc[perm.group].push(perm);
      return acc;
    },
    {} as Record<PermissionGroup, typeof PERMISSION_LIST>
  );

  const isEveryone = role.position === 0;

  return (
    <div style={{ paddingBottom: "100px" }}>
      {/* ──────────── Заголовок + Delete ──────────── */}
      <div className="flex items-center justify-between" style={{ marginBottom: "24px" }}>
        <div>
          <h3
            className="text-foreground"
            style={{ fontSize: "20px", fontWeight: 600, lineHeight: "24px" }}
          >
            Редактирование — {role.name}
          </h3>
          <p
            className="text-muted-foreground"
            style={{ fontSize: "13px", lineHeight: "18px", marginTop: "4px" }}
          >
            Настройте название, цвет и права доступа роли
          </p>
        </div>
        {!isEveryone && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleteRole.isPending}
            className={cn(
              "flex items-center gap-[6px] rounded-[4px]",
              "text-red-400 hover:text-red-300 hover:bg-red-500/10",
              "transition-colors duration-100 cursor-pointer",
              "disabled:opacity-50 disabled:cursor-not-allowed"
            )}
            style={{ padding: "8px 14px", fontSize: "14px", lineHeight: "20px" }}
          >
            <Trash2 style={{ width: "16px", height: "16px" }} />
            <span>Удалить роль</span>
          </button>
        )}
      </div>

      {/* ──────────── Секция: Основные настройки ──────────── */}
      <div
        className="rounded-[8px]"
        style={{ backgroundColor: "#2b2d31", padding: "20px" }}
      >
        {/* Название */}
        <div>
          <label
            className="block text-muted-foreground uppercase tracking-wider"
            style={{ fontSize: "11px", fontWeight: 700, lineHeight: "16px", marginBottom: "8px" }}
          >
            Название роли
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            maxLength={100}
            className={cn(
              "w-full rounded-[4px] text-foreground",
              "bg-[#1e1f22] border border-[rgba(255,255,255,0.06)]",
              "focus:outline-none focus:ring-1 focus:ring-primary",
              "transition-colors"
            )}
            style={{ padding: "10px 12px", fontSize: "15px", lineHeight: "20px" }}
          />
        </div>

        {/* Разделитель */}
        <div style={{ height: "1px", backgroundColor: "rgba(255,255,255,0.06)", margin: "20px 0" }} />

        {/* Цвет */}
        <div>
          <label
            className="block text-muted-foreground uppercase tracking-wider"
            style={{ fontSize: "11px", fontWeight: 700, lineHeight: "16px", marginBottom: "8px" }}
          >
            Цвет роли
          </label>
          <ColorPicker
            value={form.color}
            onChange={(color) => setForm((prev) => ({ ...prev, color }))}
          />
        </div>

        {/* Разделитель */}
        <div style={{ height: "1px", backgroundColor: "rgba(255,255,255,0.06)", margin: "20px 0" }} />

        {/* Выделять роль */}
        <div className="flex items-center justify-between" style={{ padding: "4px 0" }}>
          <div>
            <p
              className="text-foreground"
              style={{ fontSize: "15px", fontWeight: 500, lineHeight: "20px" }}
            >
              Выделять участников отдельно
            </p>
            <p
              className="text-muted-foreground"
              style={{ fontSize: "13px", lineHeight: "18px", marginTop: "4px" }}
            >
              Участники с этой ролью будут отображаться в отдельной группе
            </p>
          </div>
          <Switch
            checked={form.isHoisted}
            onCheckedChange={(checked) =>
              setForm((prev) => ({ ...prev, isHoisted: checked }))
            }
          />
        </div>
      </div>

      {/* ──────────── Секция: Права доступа ──────────── */}
      <div style={{ marginTop: "24px" }}>
        <h4
          className="text-foreground"
          style={{ fontSize: "16px", fontWeight: 600, lineHeight: "20px", marginBottom: "4px" }}
        >
          Права доступа
        </h4>
        <p
          className="text-muted-foreground"
          style={{ fontSize: "13px", lineHeight: "18px", marginBottom: "16px" }}
        >
          Управляйте тем, что могут делать участники с этой ролью
        </p>

        {(Object.keys(permsByGroup) as PermissionGroup[]).map((group, groupIndex) => (
          <div key={group} style={{ marginBottom: groupIndex < Object.keys(permsByGroup).length - 1 ? "16px" : "0" }}>
            {/* Заголовок группы */}
            <p
              className="text-muted-foreground/60 uppercase tracking-wider"
              style={{ fontSize: "11px", fontWeight: 700, lineHeight: "16px", marginBottom: "8px" }}
            >
              {PERMISSION_GROUP_LABELS[group]}
            </p>

            {/* Права в группе — единый блок */}
            <div
              className="rounded-[8px] overflow-hidden"
              style={{ backgroundColor: "#2b2d31" }}
            >
              {permsByGroup[group].map((perm, permIndex) => (
                <div
                  key={perm.key}
                  className="flex items-center justify-between hover:bg-[#35363c]/50 transition-colors duration-100"
                  style={{
                    padding: "12px 16px",
                    borderBottom: permIndex < permsByGroup[group].length - 1
                      ? "1px solid rgba(255,255,255,0.04)"
                      : "none",
                  }}
                >
                  <div style={{ paddingRight: "16px" }}>
                    <p
                      className="text-foreground"
                      style={{ fontSize: "15px", fontWeight: 500, lineHeight: "20px" }}
                    >
                      {perm.label}
                    </p>
                    <p
                      className="text-muted-foreground"
                      style={{ fontSize: "13px", lineHeight: "18px", marginTop: "2px" }}
                    >
                      {perm.description}
                    </p>
                  </div>
                  <Switch
                    checked={hasPermission(form.permissions, perm.bit)}
                    onCheckedChange={() => togglePerm(perm.bit)}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Плашка несохраненных изменений */}
      <UnsavedChangesBar
        visible={hasChanges}
        onReset={handleReset}
        onSave={handleSave}
        isSaving={updateRole.isPending}
      />
    </div>
  );
}
