/**
 * Страница принятия invite-ссылки
 *
 * Показывает информацию о сервере по invite-коду
 * и кнопку "Вступить". После вступления редиректит на сервер.
 *
 * @module pages/InvitePage
 */

import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Loader2, Users, AlertCircle } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { getInviteInfoApi, joinByInviteApi, type InviteInfo } from "@/api/invites.api";

/**
 * Страница /invite/:code
 *
 * Загружает информацию об invite, показывает карточку сервера.
 * Для авторизованных — кнопка "Вступить".
 * Для неавторизованных — кнопка "Войти".
 */
export function InvitePage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isAuthLoading = useAuthStore((s) => s.isLoading);
  const checkAuth = useAuthStore((s) => s.checkAuth);

  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  /** Проверка auth при загрузке */
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  /** Загрузка информации об invite */
  useEffect(() => {
    if (!code) return;

    async function loadInvite() {
      setIsLoading(true);
      setError(null);
      try {
        const info = await getInviteInfoApi(code!);
        setInvite(info);
      } catch (err: unknown) {
        const message =
          err && typeof err === "object" && "response" in err
            ? (err as { response: { data: { message: string } } }).response?.data?.message
            : "Приглашение не найдено или недействительно";
        setError(message || "Приглашение не найдено");
      } finally {
        setIsLoading(false);
      }
    }

    loadInvite();
  }, [code]);

  /** Вступление на сервер */
  async function handleJoin() {
    if (!code) return;
    setIsJoining(true);
    setJoinError(null);
    try {
      const server = await joinByInviteApi(code);
      navigate(`/channels/${server.id}`);
    } catch (err: unknown) {
      const message =
        err && typeof err === "object" && "response" in err
          ? (err as { response: { data: { message: string } } }).response?.data?.message
          : "Ошибка вступления";
      setJoinError(message || "Ошибка вступления на сервер");
    } finally {
      setIsJoining(false);
    }
  }

  /** Показываем spinner пока auth загружается */
  if (isAuthLoading || isLoading) {
    return (
      <div
        className="bg-background flex items-center justify-center"
        style={{ minHeight: "100vh" }}
      >
        <Loader2
          className="animate-spin text-primary"
          style={{ width: "48px", height: "48px" }}
        />
      </div>
    );
  }

  /** Ошибка загрузки invite */
  if (error) {
    return (
      <div
        className="bg-background flex items-center justify-center"
        style={{ minHeight: "100vh" }}
      >
        <div
          className="bg-[#1e1f22] border border-border/50 rounded-2xl text-center"
          style={{ padding: "48px", maxWidth: "420px", width: "100%" }}
        >
          <AlertCircle
            className="text-red-400 mx-auto"
            style={{ width: "48px", height: "48px", marginBottom: "16px" }}
          />
          <h1 className="text-xl font-bold text-foreground">{error}</h1>
          <p className="text-sm text-muted-foreground" style={{ marginTop: "8px" }}>
            Ссылка могла истечь или быть неверной.
          </p>
          <Link to="/channels">
            <button
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-lg transition-colors cursor-pointer"
              style={{ marginTop: "24px", height: "44px" }}
            >
              На главную
            </button>
          </Link>
        </div>
      </div>
    );
  }

  /** Карточка invite */
  return (
    <div
      className="bg-background flex items-center justify-center"
      style={{ minHeight: "100vh" }}
    >
      <div
        className="bg-[#1e1f22] border border-border/50 rounded-2xl text-center"
        style={{ padding: "48px", maxWidth: "420px", width: "100%" }}
      >
        {/* Иконка сервера */}
        <div
          className="mx-auto rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20"
          style={{ width: "80px", height: "80px", marginBottom: "20px" }}
        >
          {invite?.serverIcon ? (
            <img
              src={invite.serverIcon}
              alt={invite.serverName}
              className="rounded-2xl"
              style={{ width: "80px", height: "80px", objectFit: "cover" }}
            />
          ) : (
            <Users
              className="text-primary/60"
              style={{ width: "36px", height: "36px" }}
            />
          )}
        </div>

        {/* Название */}
        <p className="text-sm text-muted-foreground uppercase tracking-wide font-medium">
          Вас пригласили на сервер
        </p>
        <h1
          className="text-2xl font-bold text-foreground"
          style={{ marginTop: "8px" }}
        >
          {invite?.serverName}
        </h1>

        {/* Ошибка join */}
        {joinError && (
          <p className="text-sm text-red-400" style={{ marginTop: "12px" }}>
            {joinError}
          </p>
        )}

        {/* Кнопки */}
        <div style={{ marginTop: "24px", display: "flex", flexDirection: "column", gap: "12px" }}>
          {isAuthenticated ? (
            <button
              onClick={handleJoin}
              disabled={isJoining}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              style={{ height: "48px", fontSize: "16px", display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              {isJoining ? (
                <Loader2 className="animate-spin" style={{ width: "20px", height: "20px" }} />
              ) : (
                "Принять приглашение"
              )}
            </button>
          ) : (
            <>
              <Link to={`/login?redirect=/invite/${code}`}>
                <button
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-lg transition-colors cursor-pointer"
                  style={{ height: "48px", fontSize: "16px" }}
                >
                  Войти и присоединиться
                </button>
              </Link>
              <p className="text-xs text-muted-foreground">
                Нет аккаунта?{" "}
                <Link
                  to={`/register?redirect=/invite/${code}`}
                  className="text-primary hover:underline"
                >
                  Зарегистрируйтесь
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
