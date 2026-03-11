/**
 * Поле ввода сообщения с поддержкой вложений
 *
 * Textarea с автоматическим ростом высоты и обработкой клавиш:
 * - Enter: отправка сообщения
 * - Shift+Enter: перенос строки
 *
 * Поддержка вложений:
 * - Кнопка "+" для выбора файла
 * - Drag-and-Drop на всю зону ввода
 * - Превью выбранного файла с кнопкой удаления
 *
 * @module features/chat/MessageInput
 */

import { useState, useRef, useCallback, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { Send, Plus, X, FileText, Image as ImageIcon, Sparkles, Lock } from "lucide-react";
import { useSendMessage } from "@/hooks/useSendMessage";
import { useWebSocket } from "@/hooks/useWebSocket";
import { uploadAttachment } from "@/api/storage.api";
import { BOT_MENTION_TAG } from "@/constants/bot";
import { useChannelPermissions } from "@/hooks/usePermissions";
import { Permissions } from "@/types/permissions";
import { hasPermission } from "@/utils/permissionUtils";

/** Свойства компонента */
interface MessageInputProps {
  /** Идентификатор канала */
  channelId: string;
  /** Название канала (для placeholder) */
  channelName: string;
}

/** MIME-типы изображений */
const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"];

/**
 * Проверяет, является ли файл изображением по MIME-типу.
 *
 * @param file - Файл для проверки
 * @returns true если файл -- изображение
 */
function isImageFile(file: File): boolean {
  return IMAGE_MIMES.includes(file.type);
}

/**
 * Поле ввода сообщения с вложениями.
 *
 * Высота textarea растёт по мере ввода текста,
 * максимальная высота -- 200px.
 *
 * Вложения загружаются через storage-service перед отправкой сообщения.
 */
export function MessageInput({ channelId, channelName }: MessageInputProps) {
  const [content, setContent] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const isTypingRef = useRef(false);

  const mutation = useSendMessage(channelId);
  const { sendTypingStart, sendTypingStop } = useWebSocket();

  /** RBAC: проверка прав */
  const { permissions: channelPerms } = useChannelPermissions(channelId);
  const canSend = hasPermission(channelPerms, Permissions.SEND_MESSAGES);
  const canAttach = hasPermission(channelPerms, Permissions.ATTACH_FILES);

  /**
   * Обработчик выбора файла через Dropzone.
   * Создаёт превью для изображений.
   */
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setSelectedFile(file);

    if (isImageFile(file)) {
      const reader = new FileReader();
      reader.onload = () => setFilePreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setFilePreview(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive, open: openFileDialog } = useDropzone({
    onDrop,
    maxSize: 25 * 1024 * 1024,
    multiple: false,
    noClick: true,
    noKeyboard: true,
    disabled: !canAttach,
  });

  /** Очистка выбранного файла */
  const clearFile = useCallback(() => {
    setSelectedFile(null);
    setFilePreview(null);
  }, []);

  /**
   * Автоматическая регулировка высоты textarea.
   * Сбрасывает до минимальной высоты, затем устанавливает scrollHeight.
   */
  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
  }, []);

  /**
   * Отправка сообщения с опциональным вложением.
   * Если есть файл -- сначала загрузка, потом отправка с URL.
   */
  const handleSend = useCallback(async () => {
    const trimmed = content.trim();
    if (!trimmed && !selectedFile) return;

    setIsUploading(true);

    try {
      let attachmentUrl: string | undefined;

      /** Загрузка файла в MinIO */
      if (selectedFile) {
        const uploadResponse = await uploadAttachment(selectedFile);
        if (uploadResponse.success && uploadResponse.data) {
          attachmentUrl = uploadResponse.data.url;
        }
      }

      /** Отправка сообщения */
      const messageContent = trimmed || " ";
      mutation.mutate({ content: messageContent, attachmentUrl });

      /** Сброс UI */
      setContent("");
      clearFile();

      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }

      /** Остановка typing */
      if (isTypingRef.current) {
        sendTypingStop(channelId);
        isTypingRef.current = false;
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    } catch {
      /* Ошибка обрабатывается mutation */
    } finally {
      setIsUploading(false);
    }
  }, [content, selectedFile, mutation, channelId, sendTypingStop, clearFile]);

  /**
   * Обработка ввода текста.
   * Отправляет typing-событие при начале ввода.
   */
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setContent(e.target.value);

      if (!isTypingRef.current && e.target.value.trim()) {
        sendTypingStart(channelId);
        isTypingRef.current = true;
      }

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        if (isTypingRef.current) {
          sendTypingStop(channelId);
          isTypingRef.current = false;
        }
      }, 3000);
    },
    [channelId, sendTypingStart, sendTypingStop]
  );

  /**
   * Обработка нажатий клавиш.
   * Enter: отправка сообщения.
   * Shift+Enter: перенос строки.
   */
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  useEffect(() => {
    adjustHeight();
  }, [content, adjustHeight]);

  /** Форматирование размера файла */
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} Б`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
  };

  return (
    <div className="shrink-0" style={{ padding: "0 16px 16px" }}>
      {!canSend ? (
        <div
          className="flex items-center justify-center gap-2 bg-[#383a40] rounded-xl text-muted-foreground/60"
          style={{ padding: "14px 16px", fontSize: "14px" }}
        >
          <Lock style={{ width: "16px", height: "16px" }} />
          <span>У вас нет прав отправлять сообщения в этот канал</span>
        </div>
      ) : (
        <div
          {...getRootProps()}
          className={`
            bg-[#383a40] rounded-xl transition-all duration-200
            ${isDragActive ? "ring-2 ring-primary bg-primary/5" : ""}
          `}
        >
          <input {...getInputProps()} />

          {/* Индикатор перетаскивания */}
          {isDragActive && (
            <div
              className="flex items-center justify-center text-primary text-sm"
              style={{ padding: "12px 16px" }}
            >
              <ImageIcon className="mr-2" style={{ width: "16px", height: "16px" }} />
              Отпустите файл для загрузки
            </div>
          )}

          {/* Превью файла */}
          {selectedFile && !isDragActive && (
            <div
              className="flex items-center border-b border-white/10"
              style={{ padding: "8px 16px", gap: "8px" }}
            >
              {filePreview ? (
                <img
                  src={filePreview}
                  alt={selectedFile.name}
                  className="rounded-md object-cover"
                  style={{ width: "48px", height: "48px" }}
                />
              ) : (
                <div
                  className="rounded-md bg-white/10 flex items-center justify-center"
                  style={{ width: "48px", height: "48px" }}
                >
                  <FileText className="text-muted-foreground" style={{ width: "20px", height: "20px" }} />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground truncate">{selectedFile.name}</p>
                <p className="text-xs text-muted-foreground">{formatFileSize(selectedFile.size)}</p>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  clearFile();
                }}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X style={{ width: "16px", height: "16px" }} />
              </button>
            </div>
          )}

          {/* Поле ввода */}
          <div className="flex items-end" style={{ padding: "4px 4px 4px 4px", gap: "4px" }}>
            {/* Кнопка "+" для файла (скрыта если нет ATTACH_FILES) */}
            {canAttach && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openFileDialog();
              }}
              className="shrink-0 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors cursor-pointer"
              style={{ width: "36px", height: "36px" }}
            >
              <Plus style={{ width: "20px", height: "20px" }} />
            </button>
            )}

            <textarea
              ref={textareaRef}
              value={content}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              placeholder={`Написать в #${channelName}`}
              rows={1}
              className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground/50 outline-none resize-none"
              style={{
                fontSize: "14px",
                lineHeight: "1.4",
                padding: "8px 0",
                maxHeight: "200px",
              }}
            />

            {/* Кнопка @AI шорткат */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (!content.startsWith(BOT_MENTION_TAG)) {
                  setContent(BOT_MENTION_TAG + content);
                }
                textareaRef.current?.focus();
              }}
              className="shrink-0 flex items-center justify-center rounded-lg transition-colors cursor-pointer"
              style={{
                width: '36px',
                height: '36px',
                color: content.startsWith(BOT_MENTION_TAG) ? 'rgb(139, 92, 246)' : 'var(--color-muted-foreground)',
                backgroundColor: content.startsWith(BOT_MENTION_TAG) ? 'rgba(139, 92, 246, 0.1)' : 'transparent',
              }}
              title="Вызвать AI-ассистента"
            >
              <Sparkles style={{ width: '16px', height: '16px' }} />
            </button>

            {/* Кнопка отправки */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSend();
              }}
              disabled={(!content.trim() && !selectedFile) || mutation.isPending || isUploading}
              className="shrink-0 flex items-center justify-center rounded-lg text-primary hover:bg-primary/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              style={{ width: "36px", height: "36px" }}
            >
              {isUploading ? (
                <div
                  className="rounded-full border-2 border-primary/30 border-t-primary animate-spin"
                  style={{ width: "18px", height: "18px" }}
                />
              ) : (
                <Send style={{ width: "18px", height: "18px" }} />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
