/**
 * Страница регистрации
 *
 * Полноэкранная страница с формой создания нового аккаунта.
 * Аналогичный дизайн со страницей входа: темная тема,
 * glassmorphism, анимации, розовый акцент.
 *
 * @module pages/RegisterPage
 */

import { Link } from "react-router-dom";
import { RegisterForm } from "@/features/auth/RegisterForm";
import { AnimatedLogo } from "@/components/animations/AnimatedLogo";

/** Страница регистрации в системе Avangard */
export function RegisterPage() {
  return (
    <div className="auth-gradient min-h-screen flex flex-col items-center justify-center p-4 gap-8">
      {/* Декоративные элементы фона */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl" />
        <div className="absolute top-2/3 right-1/4 w-64 h-64 bg-cyan-500/3 rounded-full blur-3xl" />
      </div>

      {/* Анимированный логотип сверху */}
      <div className="relative">
        <AnimatedLogo />
      </div>

      {/* Карточка регистрации */}
      <div className="relative w-full max-w-md animate-slide-up">
        <div className="glass-card rounded-2xl animate-glow-pulse">
          {/* Заголовок */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4 border border-primary/20">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-primary"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <line x1="19" y1="8" x2="19" y2="14" />
                <line x1="22" y1="11" x2="16" y2="11" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight">
              Создать аккаунт
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Присоединяйтесь к Avangard
            </p>
          </div>

          {/* Форма регистрации */}
          <RegisterForm />

          {/* Ссылка на логин */}
          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Уже есть аккаунт?{" "}
              <Link
                to="/login"
                className="text-primary hover:text-primary-hover font-medium transition-colors duration-200 underline underline-offset-4 decoration-primary/30 hover:decoration-primary"
              >
                Войти
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
