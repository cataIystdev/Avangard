/**
 * Компонент защиты приватных маршрутов
 *
 * Проверяет состояние авторизации пользователя.
 * Если пользователь не авторизован -- перенаправляет на /login.
 * Во время проверки (isLoading) отображает индикатор загрузки.
 *
 * @module routes/PrivateRoute
 */

import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "@/store/useAuthStore";

/**
 * Guard-компонент для приватных маршрутов.
 * Используется как layout-элемент в конфигурации роутера.
 */
export function PrivateRoute() {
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

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
