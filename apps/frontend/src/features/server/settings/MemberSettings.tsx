/**
 * Вкладка "Участники" настроек сервера (MemberSettings)
 *
 * Таблица участников сервера с возможностью назначения и снятия ролей.
 * Роли отображаются как цветные бэйджи рядом с ником.
 * Popover для быстрого управления ролями.
 *
 * @module features/server/settings/MemberSettings
 */

import { useState } from "react";
import { X, Plus, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useServerMembers } from "@/hooks/useServers";
import { useRoles, useAssignRole, useRemoveRole } from "@/hooks/useRoles";
import type { IRole } from "@/types";

/** Свойства компонента MemberSettings */
interface MemberSettingsProps {
  serverId: string;
}

/**
 * Таблица участников с управлением ролями.
 */
export function MemberSettings({ serverId }: MemberSettingsProps) {
  const { data: members, isLoading: membersLoading } = useServerMembers(serverId);
  const { data: roles } = useRoles(serverId);
  const assignRole = useAssignRole(serverId);
  const removeRole = useRemoveRole(serverId);

  /** ID пользователя с открытым popover назначения ролей */
  const [activePopoverUserId, setActivePopoverUserId] = useState<string | null>(null);

  /** Роли без @everyone для отображения */
  const assignableRoles = (roles ?? []).filter((r) => r.position > 0);

  /** Получить IRole по id */
  function getRoleById(roleId: string): IRole | undefined {
    return roles?.find((r) => r.id === roleId);
  }

  if (membersLoading) {
    return (
      <div className="space-y-3">
        <div className="h-8 w-48 bg-[#2b2d31] rounded animate-pulse" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-14 bg-[#2b2d31] rounded animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div>
      <h2
        className="text-foreground"
        style={{ fontSize: "20px", fontWeight: 600, lineHeight: "24px" }}
      >
        Участники
      </h2>
      <p
        className="text-muted-foreground"
        style={{ fontSize: "13px", lineHeight: "18px", marginTop: "4px", marginBottom: "20px" }}
      >
        {members?.length ?? 0} участников
      </p>

      {/* Поиск (заглушка) */}
      <div
        className="rounded-[4px]"
        style={{
          backgroundColor: "#1e1f22",
          padding: "6px 10px",
          marginBottom: "16px",
          fontSize: "14px",
          color: "#72767d",
        }}
      >
        Поиск по участникам
      </div>

      {/* Разделитель */}
      <div style={{ height: "1px", backgroundColor: "rgba(255,255,255,0.06)", marginBottom: "8px" }} />

      {/* Список участников */}
      <div>
        {members?.map((member) => (
          <div
            key={member.userId}
            className={cn(
              "flex items-center justify-between rounded-[4px]",
              "hover:bg-[#2b2d31]/50 transition-colors duration-100"
            )}
            style={{ padding: "8px 8px", borderBottom: "1px solid rgba(255,255,255,0.04)" }}
          >
            {/* Аватар + Никнейм + Роли */}
            <div className="flex items-center gap-[10px] min-w-0 flex-1">
              {/* Аватар */}
              <div
                className="rounded-full bg-[#5865f2] flex items-center justify-center text-white font-semibold shrink-0"
                style={{ width: "32px", height: "32px", fontSize: "13px" }}
              >
                {member.avatarUrl ? (
                  <img
                    src={member.avatarUrl}
                    alt={member.username}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  member.username.charAt(0).toUpperCase()
                )}
              </div>

              {/* Ник + бейджи ролей */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-[6px] flex-wrap">
                  <span
                    className="text-foreground truncate"
                    style={{ fontSize: "14px", fontWeight: 500, lineHeight: "18px" }}
                  >
                    {member.username}
                  </span>

                  {/* Legacy роль */}
                  <span
                    className="shrink-0"
                    style={{
                      fontSize: "10px",
                      fontWeight: 600,
                      lineHeight: "14px",
                      padding: "1px 5px",
                      borderRadius: "3px",
                      backgroundColor:
                        member.role === "OWNER"
                          ? "rgba(252, 168, 73, 0.15)"
                          : member.role === "ADMIN"
                            ? "rgba(87, 242, 135, 0.15)"
                            : "rgba(255,255,255,0.06)",
                      color:
                        member.role === "OWNER"
                          ? "#fca849"
                          : member.role === "ADMIN"
                            ? "#57f287"
                            : "#72767d",
                    }}
                  >
                    {member.role === "OWNER"
                      ? "Владелец"
                      : member.role === "ADMIN"
                        ? "Админ"
                        : "Участник"}
                  </span>
                </div>

                {/* RBAC роли как бейджи */}
                {member.roleIds && member.roleIds.length > 0 && (
                  <div className="flex flex-wrap gap-[4px]" style={{ marginTop: "4px" }}>
                    {member.roleIds.map((roleId) => {
                      const role = getRoleById(roleId);
                      if (!role || role.position === 0) return null; // Скрываем @everyone
                      return (
                        <span
                          key={roleId}
                          className="inline-flex items-center gap-[4px] shrink-0"
                          style={{
                            fontSize: "12px",
                            fontWeight: 500,
                            lineHeight: "16px",
                            padding: "0 6px",
                            height: "22px",
                            borderRadius: "4px",
                            backgroundColor: "rgba(255,255,255,0.06)",
                            color: "#dbdee1",
                          }}
                        >
                          <div
                            className="rounded-full shrink-0"
                            style={{
                              width: "12px",
                              height: "12px",
                              backgroundColor: role.color,
                            }}
                          />
                          <span className="truncate" style={{ maxWidth: "100px" }}>{role.name}</span>
                          <button
                            type="button"
                            onClick={() => removeRole.mutate({ userId: member.userId, roleId })}
                            className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                            style={{ marginLeft: "2px" }}
                          >
                            <X style={{ width: "10px", height: "10px" }} />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Кнопка добавления роли */}
            <div className="relative shrink-0" style={{ marginLeft: "8px" }}>
              <button
                type="button"
                onClick={() =>
                  setActivePopoverUserId(
                    activePopoverUserId === member.userId ? null : member.userId
                  )
                }
                className={cn(
                  "flex items-center gap-[4px] rounded-[4px] cursor-pointer",
                  "text-muted-foreground hover:text-foreground hover:bg-[#404249]",
                  "transition-colors duration-100"
                )}
                style={{ padding: "4px 8px", fontSize: "12px", lineHeight: "16px" }}
              >
                <Plus style={{ width: "14px", height: "14px" }} />
                <ChevronDown style={{ width: "10px", height: "10px" }} />
              </button>

              {/* Popover выбора ролей */}
              {activePopoverUserId === member.userId && (
                <RoleAssignPopover
                  roles={assignableRoles}
                  assignedRoleIds={member.roleIds ?? []}
                  onAssign={(roleId: string) => assignRole.mutate({ userId: member.userId, roleId })}
                  onRemove={(roleId: string) => removeRole.mutate({ userId: member.userId, roleId })}
                  onClose={() => setActivePopoverUserId(null)}
                />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Popover для назначения/снятия ролей.
 */
function RoleAssignPopover({
  roles,
  assignedRoleIds,
  onAssign,
  onRemove,
  onClose,
}: {
  roles: IRole[];
  assignedRoleIds: string[];
  onAssign: (roleId: string) => void;
  onRemove: (roleId: string) => void;
  onClose: () => void;
}) {
  return (
    <div
      className="absolute right-0 top-full z-50"
      style={{
        width: "200px",
        marginTop: "4px",
      }}
    >
      <div
        className="rounded-[4px]"
        style={{
          backgroundColor: "#111214",
          boxShadow: "0 8px 24px rgba(0,0,0,0.36)",
          padding: "6px",
        }}
      >
        {/* Заголовок */}
        <div
          className="flex items-center justify-between"
          style={{ padding: "4px 6px 6px 6px", borderBottom: "1px solid rgba(255,255,255,0.06)", marginBottom: "4px" }}
        >
          <p
            className="text-muted-foreground uppercase"
            style={{ fontSize: "11px", fontWeight: 700, letterSpacing: "0.02em" }}
          >
            Роли
          </p>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X style={{ width: "14px", height: "14px" }} />
          </button>
        </div>

        {/* Список ролей */}
        <div className="overflow-y-auto" style={{ maxHeight: "200px" }}>
          {roles.map((role) => {
            const isAssigned = assignedRoleIds.includes(role.id);
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => (isAssigned ? onRemove(role.id) : onAssign(role.id))}
                className={cn(
                  "flex items-center gap-[8px] w-full rounded-[2px] text-left cursor-pointer",
                  "transition-colors duration-75",
                  isAssigned
                    ? "bg-primary/15 text-white"
                    : "text-[#b5bac1] hover:bg-[rgba(255,255,255,0.06)] hover:text-white"
                )}
                style={{ padding: "6px 8px", fontSize: "14px", lineHeight: "18px" }}
              >
                <div
                  className="rounded-full shrink-0"
                  style={{ width: "12px", height: "12px", backgroundColor: role.color }}
                />
                <span className="truncate flex-1">{role.name}</span>
                {isAssigned && (
                  <span style={{ fontSize: "12px", color: "#72767d" }}>✓</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
