/**
 * Форма регистрации нового пользователя
 *
 * Компонент с полями username, email и password. Использует Zustand стор
 * для отправки данных. Отображает серверные ошибки валидации
 * ("email уже занят", "username уже существует" и т.д.).
 *
 * @module features/auth/RegisterForm
 */

import { useState, type FormEvent } from "react";
import { useAuthStore } from "@/store/useAuthStore";

/**
 * Форма регистрации.
 * Содержит поля username, email и password с клиентской валидацией.
 */
export function RegisterForm() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { register, isLoading, error, clearError } = useAuthStore();

  /** Обработка отправки формы */
  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    clearError();
    await register({ username, email, password });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* Поле имени пользователя */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor="register-username"
          className="text-sm font-medium text-foreground/80"
        >
          Имя пользователя
        </label>
        <input
          id="register-username"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="От 3 до 32 символов"
          required
          minLength={3}
          maxLength={32}
          autoComplete="username"
          className="h-11 rounded-lg bg-secondary/50 border border-border px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all duration-200"
        />
      </div>

      {/* Поле email */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor="register-email"
          className="text-sm font-medium text-foreground/80"
        >
          Электронная почта
        </label>
        <input
          id="register-email"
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
          htmlFor="register-password"
          className="text-sm font-medium text-foreground/80"
        >
          Пароль
        </label>
        <input
          id="register-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Минимум 8 символов"
          required
          minLength={8}
          autoComplete="new-password"
          className="h-11 rounded-lg bg-secondary/50 border border-border px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all duration-200"
        />
      </div>

      {/* Блок ошибки */}
      {error && (
        <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive animate-fade-in">
          {error}
        </div>
      )}

      {/* Кнопка регистрации */}
      <button
        type="submit"
        disabled={isLoading}
        className="h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 active:scale-[0.98] mt-1"
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Регистрация...
          </span>
        ) : (
          "Создать аккаунт"
        )}
      </button>
    </form>
  );
}
