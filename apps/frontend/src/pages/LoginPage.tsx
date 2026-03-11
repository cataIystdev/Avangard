/**
 * Страница входа в систему
 *
 * Полноэкранная страница с формой авторизации.
 * Темный дизайн с розовым акцентом, glassmorphism-эффектами
 * и плавными анимациями появления.
 *
 * @module pages/LoginPage
 */

import { Link } from "react-router-dom";
import { LoginForm } from "@/features/auth/LoginForm";
import { AnimatedLogo } from "@/components/animations/AnimatedLogo";

/** Страница входа в систему Avangard */
export function LoginPage() {
  return (
    <div className="auth-gradient min-h-screen flex flex-col items-center justify-center p-4 gap-8">
      {/* Декоративные элементы фона */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl" />
        <div className="absolute top-1/3 left-1/4 w-64 h-64 bg-cyan-500/3 rounded-full blur-3xl" />
      </div>

      {/* Анимированный логотип сверху */}
      <div className="relative">
        <AnimatedLogo />
      </div>

      {/* Карточка авторизации */}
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
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight">
              Войти
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Войдите в свой аккаунт
            </p>
          </div>

          {/* Форма входа */}
          <LoginForm />

          {/* Ссылка на регистрацию */}
          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Нет аккаунта?{" "}
              <Link
                to="/register"
                className="text-primary hover:text-primary-hover font-medium transition-colors duration-200 underline underline-offset-4 decoration-primary/30 hover:decoration-primary"
              >
                Зарегистрироваться
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
