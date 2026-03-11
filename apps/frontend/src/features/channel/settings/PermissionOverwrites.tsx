/**
 * Матрица переопределений прав канала (PermissionOverwrites)
 *
 * Split layout:
 * - Слева: список субъектов (роли/участники с оверрайтами)
 * - Справа: матрица прав с TriStateToggle для выбранного субъекта
 *
 * Дизайн-система идентична RoleEditor из настроек сервера:
 * карточный layout, pixel-perfect inline styles, разделители.
 *
 * @module features/channel/settings/PermissionOverwrites
 */

import { useState } from "react";
import { Plus, Trash2, Shield, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { TriStateToggle } from "@/components/ui/tri-state-toggle";
import { UnsavedChangesBar } from "@/components/UnsavedChangesBar";
import { useOverwrites, useUpsertOverwrite, useDeleteOverwrite } from "@/hooks/useRoles";
import { useRoles } from "@/hooks/useRoles";
import { useParams } from "react-router-dom";
import {
  PERMISSION_LIST,
  PERMISSION_GROUP_LABELS,
  type PermissionGroup,
} from "@/types/permissions";

/**
 * Права, доступные для channel overwrites (без серверных: general).
 * Каналам доступны только text и voice группы.
 */
const CHANNEL_PERMISSION_LIST = PERMISSION_LIST.filter(
  (p) => p.group !== "general"
);
import {
  getTriState,
  setTriState,
} from "@/utils/permissionUtils";
import type { IOverwrite, TriState } from "@/types";

/** Свойства компонента PermissionOverwrites */
interface PermissionOverwritesProps {
  channelId: string;
  channelType: "TEXT" | "VOICE";
}

/**
 * Матрица переопределений прав канала.
 */
export function PermissionOverwrites({ channelId, channelType }: PermissionOverwritesProps) {
  const { serverId } = useParams<{ serverId: string }>();
  const { data: overwrites, isLoading } = useOverwrites(channelId);
  const { data: roles } = useRoles(serverId);
  const upsertOverwrite = useUpsertOverwrite(channelId);
  const deleteOverwrite = useDeleteOverwrite(channelId);

  /** Выбранный субъект */
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);

  /** Показывать ли попап добавления */
  const [showAddPopup, setShowAddPopup] = useState(false);

  /** Текущий оверрайт выбранного субъекта */
  const currentOverwrite = overwrites?.find((o) => o.subjectId === selectedSubjectId);

  /** Имя субъекта по ID */
  function getSubjectName(ow: IOverwrite): string {
    if (ow.subjectType === "ROLE") {
      const role = roles?.find((r) => r.id === ow.subjectId);
      return role?.name ?? "Неизвестная роль";
    }
    return "Участник";
  }

  /** Цвет субъекта */
  function getSubjectColor(ow: IOverwrite): string {
    if (ow.subjectType === "ROLE") {
      const role = roles?.find((r) => r.id === ow.subjectId);
      return role?.color ?? "#99aab5";
    }
    return "#5865f2";
  }

  /** Роли доступные для добавления (без уже добавленных) */
  const availableRoles = (roles ?? []).filter(
    (r) => !overwrites?.some((o) => o.subjectId === r.id)
  );

  /** Добавление нового оверрайта для роли */
  function handleAddRole(roleId: string) {
    upsertOverwrite.mutate({
      subjectId: roleId,
      subjectType: "ROLE",
      allow: "0",
      deny: "0",
    });
    setShowAddPopup(false);
    setSelectedSubjectId(roleId);
  }

  /** Удаление оверрайта */
  function handleDeleteOverwrite() {
    if (!selectedSubjectId) return;
    deleteOverwrite.mutate(selectedSubjectId);
    setSelectedSubjectId(null);
  }

  if (isLoading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div
          className="animate-pulse"
          style={{ height: "32px", width: "200px", backgroundColor: "#2b2d31", borderRadius: "8px" }}
        />
        <div
          className="animate-pulse"
          style={{ height: "260px", backgroundColor: "#2b2d31", borderRadius: "8px" }}
        />
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: "100px" }}>
      {/* ──────────── Заголовок ──────────── */}
      <div style={{ marginBottom: "24px" }}>
        <h3
          className="text-foreground"
          style={{ fontSize: "20px", fontWeight: 600, lineHeight: "24px" }}
        >
          Права доступа
        </h3>
        <p
          className="text-muted-foreground"
          style={{ fontSize: "13px", lineHeight: "18px", marginTop: "4px" }}
        >
          Переопределения прав для ролей и участников в этом канале
        </p>
      </div>

      <div style={{ display: "flex", gap: "24px" }}>
        {/* ──────────── Список субъектов (слева) ──────────── */}
        <div style={{ width: "200px", minWidth: "200px", flexShrink: 0 }}>
          {/* Кнопка добавления */}
          <div style={{ position: "relative", marginBottom: "8px" }}>
            <button
              type="button"
              onClick={() => setShowAddPopup(!showAddPopup)}
              className="text-primary hover:bg-primary/10 transition-colors duration-100 cursor-pointer"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                width: "100%",
                padding: "8px 10px",
                borderRadius: "4px",
                fontSize: "14px",
                lineHeight: "20px",
                fontWeight: 500,
              }}
            >
              <Plus style={{ width: "16px", height: "16px" }} />
              <span>Добавить роль</span>
            </button>

            {/* Попап выбора роли */}
            {showAddPopup && availableRoles.length > 0 && (
              <div
                className="animate-in fade-in-0 slide-in-from-top-2 duration-150"
                style={{
                  position: "absolute",
                  left: 0,
                  top: "100%",
                  marginTop: "4px",
                  width: "100%",
                  zIndex: 50,
                  backgroundColor: "#111214",
                  borderRadius: "8px",
                  border: "1px solid #2b2d31",
                  padding: "6px",
                  maxHeight: "200px",
                  overflowY: "auto",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
                }}
              >
                {availableRoles.map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => handleAddRole(role.id)}
                    className="text-[#b5bac1] hover:bg-[#35363c] hover:text-white transition-colors duration-100 cursor-pointer"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "4px",
                      fontSize: "14px",
                      lineHeight: "20px",
                    }}
                  >
                    <div
                      style={{
                        width: "12px",
                        height: "12px",
                        borderRadius: "50%",
                        flexShrink: 0,
                        backgroundColor: role.color,
                      }}
                    />
                    <span className="truncate">{role.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Разделитель */}
          <div style={{ height: "1px", backgroundColor: "rgba(255,255,255,0.06)", margin: "4px 0 8px 0" }} />

          {/* Список существующих оверрайтов */}
          <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
            {overwrites?.map((ow) => (
              <button
                key={ow.id}
                type="button"
                onClick={() => setSelectedSubjectId(ow.subjectId)}
                className={cn(
                  "transition-colors duration-100 cursor-pointer",
                  selectedSubjectId === ow.subjectId
                    ? "bg-[#404249] text-white"
                    : "text-[#b5bac1] hover:bg-[#35363c]/70 hover:text-[#dbdee1]"
                )}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  width: "100%",
                  padding: "0 10px",
                  height: "33px",
                  borderRadius: "4px",
                  fontSize: "14px",
                  lineHeight: "20px",
                  fontWeight: 500,
                }}
              >
                {ow.subjectType === "ROLE" ? (
                  <Shield style={{ width: "16px", height: "16px", flexShrink: 0, color: getSubjectColor(ow) }} />
                ) : (
                  <User style={{ width: "16px", height: "16px", flexShrink: 0 }} />
                )}
                <span className="truncate">{getSubjectName(ow)}</span>
              </button>
            ))}

            {(!overwrites || overwrites.length === 0) && (
              <p
                className="text-muted-foreground"
                style={{ fontSize: "13px", padding: "12px 10px" }}
              >
                Нет переопределений
              </p>
            )}
          </div>
        </div>

        {/* ──────────── Матрица прав (справа) ──────────── */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {currentOverwrite ? (
            <OverwriteEditorPanel
              key={currentOverwrite.subjectId}
              overwrite={currentOverwrite}
              subjectName={getSubjectName(currentOverwrite)}
              channelId={channelId}
              channelType={channelType}
              onDelete={handleDeleteOverwrite}
            />
          ) : (
            <div
              className="text-muted-foreground"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: "200px",
                fontSize: "14px",
                backgroundColor: "#2b2d31",
                borderRadius: "8px",
              }}
            >
              Выберите роль или участника для настройки прав
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Панель редактирования одного оверрайта.
 *
 * Дизайн-система идентична RoleEditor:
 * карточки с bg #2b2d31, 12px 16px padding, разделители.
 */
function OverwriteEditorPanel({
  overwrite,
  subjectName,
  channelId,
  channelType,
  onDelete,
}: {
  overwrite: IOverwrite;
  subjectName: string;
  channelId: string;
  channelType: "TEXT" | "VOICE";
  onDelete: () => void;
}) {
  const upsertOverwrite = useUpsertOverwrite(channelId);

  /** Локальное состояние формы (инициализируется из overwrite) */
  const [localAllow, setLocalAllow] = useState(overwrite.allow);
  const [localDeny, setLocalDeny] = useState(overwrite.deny);

  /** Есть ли несохраненные изменения */
  const hasChanges =
    localAllow !== overwrite.allow || localDeny !== overwrite.deny;

  /** Группировка прав по категориям (фильтрация по типу канала) */
  const allowedGroup = channelType === "VOICE" ? "voice" : "text";
  const filteredPerms = CHANNEL_PERMISSION_LIST.filter(
    (p) => p.group === allowedGroup
  );
  const permsByGroup = filteredPerms.reduce(
    (acc, perm) => {
      if (!acc[perm.group]) acc[perm.group] = [];
      acc[perm.group].push(perm);
      return acc;
    },
    {} as Record<PermissionGroup, typeof CHANNEL_PERMISSION_LIST>
  );

  /** Переключение 3-позиционного состояния */
  function handleTriStateChange(permBit: bigint, newState: TriState) {
    const { allow, deny } = setTriState(localAllow, localDeny, permBit, newState);
    setLocalAllow(allow);
    setLocalDeny(deny);
  }

  /** Сохранение */
  function handleSave() {
    upsertOverwrite.mutate({
      subjectId: overwrite.subjectId,
      subjectType: overwrite.subjectType,
      allow: localAllow,
      deny: localDeny,
    });
  }

  /** Сброс */
  function handleReset() {
    setLocalAllow(overwrite.allow);
    setLocalDeny(overwrite.deny);
  }

  return (
    <div style={{ paddingBottom: "60px" }}>
      {/* ──────────── Заголовок + Delete ──────────── */}
      <div className="flex items-center justify-between" style={{ marginBottom: "16px" }}>
        <h4
          className="text-foreground"
          style={{ fontSize: "16px", fontWeight: 600, lineHeight: "20px" }}
        >
          {subjectName}
        </h4>
        <button
          type="button"
          onClick={onDelete}
          className={cn(
            "flex items-center gap-[6px] rounded-[4px]",
            "text-red-400 hover:text-red-300 hover:bg-red-500/10",
            "transition-colors duration-100 cursor-pointer"
          )}
          style={{ padding: "8px 14px", fontSize: "14px", lineHeight: "20px" }}
        >
          <Trash2 style={{ width: "16px", height: "16px" }} />
          <span>Удалить</span>
        </button>
      </div>

      {/* ──────────── Группы прав ──────────── */}
      {(Object.keys(permsByGroup) as PermissionGroup[]).map((group, groupIndex) => (
        <div key={group} style={{ marginBottom: groupIndex < Object.keys(permsByGroup).length - 1 ? "16px" : "0" }}>
          {/* Заголовок группы */}
          <p
            className="text-muted-foreground/60 uppercase tracking-wider"
            style={{ fontSize: "11px", fontWeight: 700, lineHeight: "16px", marginBottom: "8px" }}
          >
            {PERMISSION_GROUP_LABELS[group]}
          </p>

          {/* Права в группе — единый блок-карточка */}
          <div
            className="rounded-[8px] overflow-hidden"
            style={{ backgroundColor: "#2b2d31" }}
          >
            {permsByGroup[group].map((perm, permIndex) => {
              const triState = getTriState(localAllow, localDeny, perm.bit);

              return (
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
                  <TriStateToggle
                    value={triState}
                    onChange={(newState) =>
                      handleTriStateChange(perm.bit, newState)
                    }
                  />
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Плашка несохраненных изменений */}
      <UnsavedChangesBar
        visible={hasChanges}
        onReset={handleReset}
        onSave={handleSave}
        isSaving={upsertOverwrite.isPending}
      />
    </div>
  );
}
