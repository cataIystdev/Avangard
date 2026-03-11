/**
 * Поповер профиля пользователя
 *
 * Всплывающая карточка при клике на аватар/имя.
 * Layout: аватар слева, SVG-тема справа (на одном уровне).
 * Секция "Роли" с цветными бейджами.
 *
 * @module components/UserProfilePopover
 */

import { useState, useRef, useEffect, useCallback, type ReactNode } from "react";
import { useParams } from "react-router-dom";
import { SvgThemeRenderer } from "./SvgThemeRenderer";
import { useRoles } from "@/hooks/useRoles";

/** Информация о пользователе для поповера */
export interface ProfileUser {
  id: string;
  username: string;
  avatarUrl?: string | null;
  profileThemeSvg?: string | null;
  roleIds?: string[];
}

/** Свойства компонента */
interface UserProfilePopoverProps {
  user: ProfileUser;
  children: ReactNode;
  side?: "left" | "right" | "top" | "bottom";
}

/**
 * Поповер профиля пользователя.
 *
 * Аватар слева, SVG-тема справа на одном уровне.
 * Ник и подпись ниже.
 * Секция "Роли" с цветными бейджами.
 */
export function UserProfilePopover({
  user,
  children,
  side = "right",
}: UserProfilePopoverProps) {
  const { serverId } = useParams<{ serverId: string }>();
  const { data: serverRoles } = useRoles(serverId);

  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  /** Вычисление позиции при открытии */
  const computePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return {};

    const rect = el.getBoundingClientRect();
    const gap = 8;

    switch (side) {
      case "right":
        return {
          position: "fixed" as const,
          top: `${Math.max(8, Math.min(rect.top, window.innerHeight - 260))}px`,
          left: `${rect.right + gap}px`,
        };
      case "left":
        return {
          position: "fixed" as const,
          top: `${Math.max(8, Math.min(rect.top, window.innerHeight - 260))}px`,
          right: `${window.innerWidth - rect.left + gap}px`,
        };
      case "top":
        return {
          position: "fixed" as const,
          bottom: `${window.innerHeight - rect.top + gap}px`,
          left: `${rect.left}px`,
        };
      case "bottom":
        return {
          position: "fixed" as const,
          top: `${rect.bottom + gap}px`,
          left: `${rect.left}px`,
        };
      default:
        return {};
    }
  }, [side]);

  const handleToggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOpen) {
      setIsOpen(false);
    } else {
      setPosition(computePosition());
      setIsOpen(true);
    }
  }, [isOpen, computePosition]);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(e: MouseEvent) {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node) &&
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  /** Роли текущего пользователя (без @everyone) */
  const memberRoles = (user.roleIds ?? [])
    .map((roleId) => serverRoles?.find((r) => r.id === roleId))
    .filter((r) => r && r.position > 0);

  return (
    <>
      <div
        ref={triggerRef}
        onClick={handleToggle}
        className="cursor-pointer"
        style={{ display: "inline-flex" }}
      >
        {children}
      </div>

      {isOpen && (
        <div
          ref={popoverRef}
          style={{
            ...position,
            width: "300px",
            zIndex: 50,
            animation: "fadeIn 0.15s ease-out",
          }}
        >
          <div
            className="rounded-xl overflow-hidden shadow-2xl"
            style={{
              backgroundColor: "#232428",
              border: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            {/* Верхняя секция: gradient на всю ширину, SVG справа поверх, аватар слева поверх */}
            <div className="relative" style={{ height: "80px" }}>
              {/* Gradient — всегда на фоне, на всю ширину */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "linear-gradient(135deg, rgba(225, 29, 143, 0.25), rgba(139, 92, 246, 0.25))",
                }}
              />

              {/* SVG-тема — поверх градиента, справа */}
              {user.profileThemeSvg && (
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    right: 0,
                    bottom: 0,
                    width: "220px",
                  }}
                  className="overflow-hidden"
                >
                  <SvgThemeRenderer
                    svgUrl={user.profileThemeSvg}
                    style={{ width: "100%", height: "100%" }}
                  />
                </div>
              )}

              {/* Аватар — поверх всего, слева */}
              <div
                className="flex items-center justify-center"
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  bottom: 0,
                  width: "80px",
                  zIndex: 1,
                }}
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.username}
                    className="rounded-full object-cover"
                    style={{ width: "56px", height: "56px" }}
                  />
                ) : (
                  <div
                    className="rounded-full bg-primary/20 flex items-center justify-center text-primary text-xl font-bold uppercase"
                    style={{ width: "56px", height: "56px" }}
                  >
                    {user.username.charAt(0)}
                  </div>
                )}
              </div>
            </div>

            {/* Нижняя секция: ник + подпись + роли */}
            <div style={{ padding: "12px 16px" }}>
              <h3 className="text-base font-semibold text-foreground">
                {user.username}
              </h3>

              <div
                className="w-full"
                style={{
                  height: "1px",
                  backgroundColor: "rgba(255,255,255,0.06)",
                  marginTop: "10px",
                }}
              />

              {/* Секция ролей */}
              {memberRoles.length > 0 && (
                <div style={{ marginTop: "10px" }}>
                  <p
                    className="text-muted-foreground/60 uppercase tracking-wider"
                    style={{ fontSize: "11px", fontWeight: 700, marginBottom: "6px" }}
                  >
                    Роли
                  </p>
                  <div className="flex flex-wrap gap-[4px]">
                    {memberRoles.map((role) => (
                      <span
                        key={role!.id}
                        className="inline-flex items-center gap-[4px]"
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
                            backgroundColor: role!.color,
                          }}
                        />
                        <span>{role!.name}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Подпись если нет ролей */}
              {memberRoles.length === 0 && (
                <>
                  <p
                    className="text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider"
                    style={{ marginTop: "8px" }}
                  >
                    Участник сервера
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
