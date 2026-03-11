/**
 * Элемент сообщения в чате
 *
 * Отображает сообщение в двух режимах:
 * - Полный: аватар + никнейм + время + текст + вложение
 * - Компактный: только текст (группировка от одного пользователя)
 *
 * Группировка: если предыдущее сообщение от того же пользователя
 * и отправлено менее 5 минут назад -- компактный вид.
 *
 * @module features/chat/MessageItem
 */

import { useState, useCallback } from "react";
import { format, isToday, isYesterday, differenceInMinutes } from "date-fns";
import { ru } from "date-fns/locale";
import { Download, FileText, Sparkles } from "lucide-react";
import { ImageViewerModal } from "./ImageViewerModal";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { BOT_USER_ID, BOT_USERNAME } from "@/constants/bot";
import { UserProfilePopover, type ProfileUser } from "@/components/UserProfilePopover";
import { SvgThemeRenderer } from "@/components/SvgThemeRenderer";
import type { Message } from "@/types";

/** Свойства компонента */
interface MessageItemProps {
  /** Данные сообщения */
  message: Message;
  /** Предыдущее сообщение (для группировки) */
  previousMessage?: Message;
  /** Маппинг userId -> displayName */
  userMap: Map<string, string>;
  /** Маппинг userId -> avatarUrl */
  avatarMap?: Map<string, string | null>;
  /** Маппинг userId -> profileThemeSvg URL */
  profileSvgMap?: Map<string, string | null>;
  /** Маппинг userId -> roleIds (RBAC роли) */
  roleIdsMap?: Map<string, string[]>;
}

/** MIME-расширения изображений */
const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg"];

/**
 * Проверяет, является ли URL ссылкой на изображение.
 *
 * @param url - URL для проверки
 * @returns true если URL ведёт на изображение
 */
function isImageUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return IMAGE_EXTENSIONS.some((ext) => lower.includes(ext));
}

/**
 * Извлекает имя файла из URL.
 *
 * @param url - Полный URL
 * @returns Имя файла
 */
function getFileNameFromUrl(url: string): string {
  try {
    const pathname = new URL(url).pathname;
    return decodeURIComponent(pathname.split("/").pop() || "файл");
  } catch {
    return "файл";
  }
}

/**
 * Форматирует дату сообщения в удобочитаемый вид.
 *
 * - Сегодня: "Сегодня в HH:mm"
 * - Вчера: "Вчера в HH:mm"
 * - Иначе: "DD.MM.YYYY HH:mm"
 */
function formatMessageDate(dateStr: string): string {
  const date = new Date(dateStr);

  if (isToday(date)) {
    return `Сегодня в ${format(date, "HH:mm")}`;
  }
  if (isYesterday(date)) {
    return `Вчера в ${format(date, "HH:mm")}`;
  }
  return format(date, "dd.MM.yyyy HH:mm", { locale: ru });
}

/**
 * Определяет, нужна ли группировка (компактный вид).
 *
 * Условия: тот же userId и < 5 минут между сообщениями.
 */
function shouldGroup(current: Message, previous?: Message): boolean {
  if (!previous) return false;
  if (current.userId !== previous.userId) return false;

  const diff = Math.abs(
    differenceInMinutes(new Date(current.createdAt), new Date(previous.createdAt))
  );
  return diff < 5;
}

/**
 * Получает displayName из userMap или fallback.
 */
function getUserDisplayName(userId: string, userMap: Map<string, string>): string {
  return userMap.get(userId) ?? userId.slice(0, 8);
}

/**
 * Рендер вложения сообщения.
 *
 * Изображения: превью с иконкой загрузки + открытие модалки просмотра.
 * Файлы: плашка с именем и кнопкой скачивания.
 */
function AttachmentRenderer({ url }: { url: string }) {
  const [isViewerOpen, setIsViewerOpen] = useState(false);

  /** Скачивание через fetch + blob (без навигации) */
  const handleDownload = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = getFileNameFromUrl(url);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, "_blank");
    }
  }, [url]);

  if (isImageUrl(url)) {
    return (
      <>
        <div
          className="group/img relative inline-block cursor-pointer"
          style={{ marginTop: "4px" }}
          onClick={() => setIsViewerOpen(true)}
        >
          <img
            src={url}
            alt="Вложение"
            className="rounded-md hover:opacity-90 transition-opacity"
            style={{ maxWidth: "400px", maxHeight: "384px", objectFit: "contain", display: "block" }}
            loading="lazy"
          />
          {/* Иконка загрузки — правый верхний угол */}
          <button
            onClick={handleDownload}
            className="absolute opacity-0 group-hover/img:opacity-100 transition-opacity rounded-md bg-black/60 hover:bg-black/80 text-white/80 hover:text-white"
            style={{ top: "6px", right: "6px", padding: "6px" }}
            title="Скачать"
          >
            <Download style={{ width: "16px", height: "16px" }} />
          </button>
        </div>

        {/* Модалка просмотра */}
        {isViewerOpen && (
          <ImageViewerModal
            src={url}
            alt="Вложение"
            onClose={() => setIsViewerOpen(false)}
          />
        )}
      </>
    );
  }

  const fileName = getFileNameFromUrl(url);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
      style={{ padding: "8px 12px", marginTop: "4px" }}
    >
      <FileText className="text-muted-foreground shrink-0" style={{ width: "20px", height: "20px" }} />
      <span className="text-sm text-primary truncate" style={{ maxWidth: "200px" }}>
        {fileName}
      </span>
      <Download className="text-muted-foreground shrink-0" style={{ width: "14px", height: "14px" }} />
    </a>
  );
}

/**
 * Элемент сообщения.
 *
 * Полный вид: аватар + никнейм + время + текст + вложение.
 * Компактный: отступ слева 48px + текст + время при наведении.
 */
export function MessageItem({ message, previousMessage, userMap, avatarMap, profileSvgMap, roleIdsMap }: MessageItemProps) {
  const isGrouped = shouldGroup(message, previousMessage);
  const isBot = message.userId === BOT_USER_ID;
  const displayName = isBot ? BOT_USERNAME : getUserDisplayName(message.userId, userMap);
  const avatarUrl = avatarMap?.get(message.userId);
  const profileSvg = profileSvgMap?.get(message.userId);

  /** Профиль пользователя для поповера */
  const profileUser: ProfileUser = {
    id: message.userId,
    username: displayName,
    avatarUrl: avatarUrl ?? null,
    profileThemeSvg: profileSvg ?? null,
    roleIds: roleIdsMap?.get(message.userId),
  };

  /** Компактный вид (группировка) */
  if (isGrouped) {
    return (
      <div
        data-message-id={message.id}
        className="group hover:bg-[#2e3035] transition-colors duration-100"
        style={{ padding: '2px 16px 2px 68px', position: 'relative' }}
      >
        {/* Время при наведении */}
        <span
          className="text-muted-foreground/0 group-hover:text-muted-foreground/50 transition-colors"
          style={{
            position: 'absolute',
            left: '16px',
            top: '4px',
            fontSize: '10px',
            width: '44px',
            textAlign: 'right',
          }}
        >
          {format(new Date(message.createdAt), "HH:mm")}
        </span>

        {message.content.trim() && (
          <div className="text-foreground/90" style={{ fontSize: '14px', wordBreak: 'break-word' }}>
            <MarkdownRenderer content={message.content} />
          </div>
        )}

        {message.attachmentUrl && <AttachmentRenderer url={message.attachmentUrl} />}
      </div>
    );
  }

  /** Полный вид */
  return (
    <div
      data-message-id={message.id}
      className="group hover:bg-[#2e3035] transition-colors duration-100"
      style={{
        padding: '8px 16px',
        display: 'flex',
        gap: '12px',
        ...(isBot ? {
          background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.06), rgba(225, 29, 143, 0.06))',
          borderLeft: '2px solid rgba(139, 92, 246, 0.3)',
        } : {}),
      }}
    >
      {/* Аватар */}
      <UserProfilePopover user={profileUser} side="right">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={displayName}
            className="shrink-0 rounded-full object-cover"
            style={{
              width: '40px',
              height: '40px',
              ...(isBot ? { border: '2px solid rgba(139, 92, 246, 0.4)' } : {}),
            }}
          />
        ) : (
          <div
            className="flex items-center justify-center text-xs font-bold uppercase shrink-0"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              ...(isBot
                ? { background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.3), rgba(225, 29, 143, 0.3))', color: 'rgb(167, 139, 250)' }
                : { backgroundColor: 'rgba(225, 29, 143, 0.2)', color: 'var(--color-primary)' }),
            }}
          >
            {isBot ? <Sparkles style={{ width: '18px', height: '18px' }} /> : displayName.charAt(0)}
          </div>
        )}
      </UserProfilePopover>

      {/* Контент */}
      <div style={{ minWidth: 0, flex: 1 }}>
        {/* Никнейм + время */}
        <div className="flex items-center" style={{ gap: '8px' }}>
          <UserProfilePopover user={profileUser} side="right">
            <span
              className="font-medium text-foreground hover:underline cursor-pointer"
              style={{ fontSize: '14px', ...(isBot ? { color: 'rgb(139, 92, 246)' } : {}) }}
            >
              {displayName}
            </span>
          </UserProfilePopover>
          {/* SVG animation mini-icon рядом с ником */}
          {profileSvg && !isBot && (
            <div
              className="rounded-full overflow-hidden shrink-0"
              style={{ width: '16px', height: '16px' }}
            >
              <SvgThemeRenderer
                svgUrl={profileSvg}
                style={{ width: '100%', height: '100%' }}
              />
            </div>
          )}
          {isBot && (
            <span
              className="inline-flex items-center gap-1 text-xs font-medium px-1.5 py-0.5 rounded"
              style={{
                background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(225, 29, 143, 0.2))',
                color: 'rgb(167, 139, 250)',
                fontSize: '10px',
              }}
            >
              <Sparkles style={{ width: '10px', height: '10px' }} />
              AI
            </span>
          )}
          <span className="text-muted-foreground/50" style={{ fontSize: '11px' }}>
            {formatMessageDate(message.createdAt)}
          </span>
        </div>

        {message.content.trim() && (
          <div
            className="text-foreground/90"
            style={{ fontSize: '14px', marginTop: '2px', wordBreak: 'break-word' }}
          >
            <MarkdownRenderer content={message.content} />
          </div>
        )}

        {/* Вложение */}
        {message.attachmentUrl && <AttachmentRenderer url={message.attachmentUrl} />}
      </div>
    </div>
  );
}
