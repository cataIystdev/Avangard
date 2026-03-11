/**
 * Форма входа в систему
 *
 * Компонент с полями email и password. Использует Zustand стор
 * для отправки данных и обработки ошибок. Отображает серверные
 * ошибки валидации ("Неверный email или пароль" и т.д.).
 *
 * @module features/auth/LoginForm
 */

import { useState, type FormEvent } from "react";
import { useAuthStore } from "@/store/useAuthStore";

/**
 * Форма авторизации.
 * Содержит поля email и password с клиентской валидацией.
 */
export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login, isLoading, error, clearError } = useAuthStore();

  /** Обработка отправки формы */
  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    clearError();
    await login({ email, password });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* Поле email */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor="login-email"
          className="text-sm font-medium text-foreground/80"
        >
          Электронная почта
        </label>
        <input
          id="login-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com"
          required
          autoComplete="email"
          className="h-11 rounded-lg bg-secondary/50 border border-border px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all duration-200"
        />
      </div>

      {/* Поле пароля */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor="login-password"
          className="text-sm font-medium text-foreground/80"
        >
          Пароль
        </label>
        <input
          id="login-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Минимум 8 символов"
          required
          minLength={1}
          autoComplete="current-password"
          className="h-11 rounded-lg bg-secondary/50 border border-border px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all duration-200"
        />
      </div>

      {/* Блок ошибки */}
      {error && (
        <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive animate-fade-in">
          {error}
        </div>
      )}

      {/* Кнопка входа */}
      <button
        type="submit"
        disabled={isLoading}
        className="h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 active:scale-[0.98] mt-1"
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Вход...
          </span>
        ) : (
          "Войти"
        )}
      </button>
    </form>
  );
}
