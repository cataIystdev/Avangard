/**
 * Модальное окно генерации invite-ссылки
 *
 * Генерирует invite-код для текущего сервера,
 * показывает полную ссылку с кнопкой копирования.
 *
 * @module features/server/InviteModal
 */

import { useState } from "react";
import { useParams } from "react-router-dom";
import { Copy, Check, Link, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUIStore } from "@/store/useUIStore";
import { createInviteApi } from "@/api/invites.api";

/**
 * Модалка "Пригласить на сервер".
 *
 * При открытии генерирует invite-код через API.
 * Показывает ссылку и кнопку "Скопировать".
 */
export function InviteModal() {
  const { serverId } = useParams<{ serverId: string }>();
  const isOpen = useUIStore((s) => s.isInviteModalOpen);
  const closeModal = useUIStore((s) => s.closeInviteModal);

  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Генерация invite при нажатии на кнопку */
  async function handleGenerate() {
    if (!serverId) return;
    setIsLoading(true);
    setError(null);
    try {
      const invite = await createInviteApi(serverId);
      const link = `${window.location.origin}/invite/${invite.code}`;
      setInviteLink(link);
    } catch (err: unknown) {
      const message =
        err && typeof err === "object" && "response" in err
          ? (err as { response: { data: { message: string } } }).response?.data?.message
          : "Ошибка создания приглашения";
      setError(message || "Ошибка создания приглашения");
    } finally {
      setIsLoading(false);
    }
  }

  /** Копирование ссылки в буфер обмена */
  async function handleCopy() {
    if (!inviteLink) return;
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  /** Сброс состояния при закрытии */
  function handleClose() {
    setInviteLink(null);
    setCopied(false);
    setError(null);
    closeModal();
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="bg-[#1e1f22] border-border/50 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-foreground">
            Пригласить на сервер
          </DialogTitle>
        </DialogHeader>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px", paddingTop: "8px" }}>
          {!inviteLink && !isLoading && (
            <>
              <p className="text-sm text-muted-foreground">
                Создайте invite-ссылку, чтобы пригласить друзей на сервер.
                Ссылка не имеет ограничений по использованию.
              </p>
              {error && (
                <p className="text-sm text-red-400">{error}</p>
              )}
              <button
                onClick={handleGenerate}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium rounded-lg transition-colors cursor-pointer"
                style={{ height: "44px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
              >
                <Link style={{ width: "16px", height: "16px" }} />
                Создать ссылку
              </button>
            </>
          )}

          {isLoading && (
            <div className="flex items-center justify-center" style={{ padding: "24px 0" }}>
              <Loader2
                className="animate-spin text-primary"
                style={{ width: "32px", height: "32px" }}
              />
            </div>
          )}

          {inviteLink && !isLoading && (
            <>
              <p className="text-sm text-muted-foreground">
                Отправьте эту ссылку другу, чтобы он мог присоединиться к серверу:
              </p>
              <div
                className="flex items-center bg-[#2b2d31] rounded-lg border border-border/50"
                style={{ padding: "8px 12px", gap: "8px" }}
              >
                <input
                  type="text"
                  readOnly
                  value={inviteLink}
                  className="flex-1 bg-transparent text-sm text-foreground outline-none"
                  style={{ minWidth: 0 }}
                />
                <button
                  onClick={handleCopy}
                  className={`text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    copied ? "text-green-400" : "text-primary hover:text-primary/80"
                  }`}
                  style={{ padding: "6px 12px", display: "flex", alignItems: "center", gap: "4px", whiteSpace: "nowrap" }}
                >
                  {copied ? (
                    <>
                      <Check style={{ width: "14px", height: "14px" }} />
                      Скопировано
                    </>
                  ) : (
                    <>
                      <Copy style={{ width: "14px", height: "14px" }} />
                      Скопировать
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
