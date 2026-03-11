/**
 * Корневой компонент приложения Avangard
 *
 * Инициализирует роутер, TanStack Query провайдер
 * и запускает проверку авторизации (checkAuth) при загрузке.
 *
 * @module App
 */

import { useEffect } from "react";
import { RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { router } from "@/routes/router";
import { useAuthStore } from "@/store/useAuthStore";
import { WebSocketProvider } from "@/providers/WebSocketProvider";

/** Экземпляр TanStack Query клиента */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

/**
 * Корневой компонент.
 *
 * При монтировании вызывает checkAuth() для восстановления
 * сессии из localStorage (через refresh-токен).
 */
function App() {
  const checkAuth = useAuthStore((state) => state.checkAuth);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <QueryClientProvider client={queryClient}>
      <WebSocketProvider>
        <RouterProvider router={router} />
      </WebSocketProvider>
    </QueryClientProvider>
  );
}

export default App;
