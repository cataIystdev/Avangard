/**
 * Конфигурация роутера приложения
 *
 * Определяет структуру маршрутов с использованием react-router v7:
 * - Публичные маршруты (/login, /register) -- доступны только гостям
 * - Приватные маршруты (/channels) -- доступны только авторизованным
 * - Корневой маршрут / -- редирект на /channels
 *
 * Приватные маршруты поддерживают deep linking:
 * /channels/:serverId/:channelId для прямого перехода
 * к конкретному каналу на сервере.
 *
 * @module routes/router
 */

import { createBrowserRouter, Navigate } from "react-router-dom";
import { PublicRoute } from "./PublicRoute";
import { PrivateRoute } from "./PrivateRoute";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { AppLayout } from "@/pages/AppLayout";
import { InvitePage } from "@/pages/InvitePage";

/**
 * Маршрутизатор приложения.
 *
 * Структура:
 * /                              -> редирект на /channels
 * /login                         -> форма входа (только для гостей)
 * /register                      -> форма регистрации (только для гостей)
 * /invite/:code                  -> страница приглашения (публичная)
 * /channels                      -> основной layout (выбор сервера)
 * /channels/:serverId            -> сервер выбран (список каналов)
 * /channels/:serverId/:channelId -> канал выбран (чат)
 */
export const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/channels" replace />,
  },
  {
    element: <PublicRoute />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
    ],
  },
  {
    path: "/invite/:code",
    element: <InvitePage />,
  },
  {
    element: <PrivateRoute />,
    children: [
      { path: "/channels", element: <AppLayout /> },
      { path: "/channels/:serverId", element: <AppLayout /> },
      { path: "/channels/:serverId/:channelId", element: <AppLayout /> },
      { path: "/channels/:serverId/boards/:boardId", element: <AppLayout /> },
    ],
  },
]);
