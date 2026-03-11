/**
 * Компонент защиты публичных маршрутов
 *
 * Если пользователь уже авторизован -- перенаправляет на /channels.
 * Предотвращает доступ к формам логина/регистрации
 * для уже авторизованных пользователей.
 *
 * @module routes/PublicRoute
 */

import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "@/store/useAuthStore";

/**
 * Guard-компонент для публичных маршрутов.
 * Редиректит авторизованных пользователей на /channels.
 */
export function PublicRoute() {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground text-sm">Загрузка...</p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/channels" replace />;
  }

  return <Outlet />;
}
