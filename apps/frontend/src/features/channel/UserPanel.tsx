/**
 * Панель текущего пользователя
 *
 * Отображается внизу ChannelSidebar.
 * Показывает аватар, никнейм, кнопку настроек и кнопку выхода.
 * Клик на аватар/имя открывает UserProfilePopover.
 *
 * @module features/channel/UserPanel
 */

import { LogOut, Settings } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useUIStore } from "@/store/useUIStore";
import { UserSettingsModal } from "@/features/user/UserSettingsModal";
import { UserProfilePopover, type ProfileUser } from "@/components/UserProfilePopover";

/**
 * Панель пользователя.
 *
 * Содержит: аватар (изображение или первая буква), никнейм, кнопки настроек и выхода.
 * Прижата к нижнему краю ChannelSidebar.
 */
export function UserPanel() {
  const { user, logout } = useAuthStore();
  const openSettingsModal = useUIStore((s) => s.openSettingsModal);

  if (!user) return null;

  /** Профиль для поповера */
  const profileUser: ProfileUser = {
    id: user.id,
    username: user.username,
    avatarUrl: user.avatarUrl ?? null,
    profileThemeSvg: user.profileThemeSvg ?? null,
  };

  return (
    <>
      <div
        className="bg-[#232428] border-t border-[#1e1f22] flex items-center gap-2"
        style={{ height: '56px', padding: '0 16px' }}
      >
        {/* Аватар — кликабельный через UserProfilePopover */}
        <UserProfilePopover user={profileUser} side="top">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.username}
              className="w-8 h-8 rounded-full object-cover shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary uppercase shrink-0">
              {user.username.charAt(0)}
            </div>
          )}
        </UserProfilePopover>

        {/* Имя пользователя — кликабельный через UserProfilePopover */}
        <div className="flex-1 min-w-0">
          <UserProfilePopover user={profileUser} side="top">
            <p className="text-sm font-medium text-foreground truncate">
              {user.username}
            </p>
          </UserProfilePopover>
        </div>

        {/* Кнопка настроек */}
        <button
          onClick={openSettingsModal}
          className="p-1.5 text-muted-foreground hover:text-foreground rounded transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Кнопка выхода */}
        <button
          onClick={logout}
          className="p-1.5 text-muted-foreground hover:text-red-400 rounded transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {/* Модальное окно настроек */}
      <UserSettingsModal />
    </>
  );
}
