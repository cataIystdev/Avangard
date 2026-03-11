/**
 * Модальное окно настроек профиля
 *
 * Позволяет пользователю:
 * 1. Загрузить аватар через react-dropzone
 * 2. Загрузить SVG-тему профиля (анимированный баннер)
 *
 * Строгая валидация типов файлов:
 * - Аватар: JPEG, PNG, WEBP до 5МБ
 * - Тема: только SVG до 2МБ
 *
 * @module features/user/UserSettingsModal
 */

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, User as UserIcon, X, Palette, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useUIStore } from "@/store/useUIStore";
import { useAuthStore } from "@/store/useAuthStore";
import { uploadAvatar, uploadAttachment } from "@/api/storage.api";
import { updateProfile } from "@/api/users.api";
import { SvgThemeRenderer } from "@/components/SvgThemeRenderer";

/** Допустимые MIME-типы аватара (SVG исключен из аватаров) */
const AVATAR_MIMES = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

/**
 * Проверяет, является ли файл валидным SVG.
 *
 * @param file - Файл для проверки
 * @returns true если файл — SVG
 */
function isValidSvgFile(file: File): boolean {
  /** Проверка MIME */
  if (file.type !== "image/svg+xml") return false;

  /** Проверка расширения */
  const ext = file.name.toLowerCase().split(".").pop();
  if (ext !== "svg") return false;

  return true;
}

/**
 * Модальное окно настроек профиля пользователя.
 *
 * Функционал:
 * - Drag-and-Drop зона для аватара (JPEG, PNG, WEBP)
 * - Drag-and-Drop зона для SVG-темы
 * - Превью и удаление текущей темы
 */
export function UserSettingsModal() {
  const isOpen = useUIStore((s) => s.isSettingsModalOpen);
  const closeModal = useUIStore((s) => s.closeSettingsModal);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [preview, setPreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** SVG-тема */
  const [svgPreview, setSvgPreview] = useState<string | null>(null);
  const [svgFile, setSvgFile] = useState<File | null>(null);
  const [isSvgUploading, setIsSvgUploading] = useState(false);

  /**
   * Обработчик выбора файла аватара через Dropzone.
   */
  const onDropAvatar = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setError(null);
    setSelectedFile(file);

    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(file);
  }, []);

  /**
   * Обработчик выбора SVG файла через Dropzone.
   * Строгая проверка: только SVG.
   */
  const onDropSvg = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    if (!isValidSvgFile(file)) {
      setError("Допускается только формат SVG");
      return;
    }

    setError(null);
    setSvgFile(file);

    /** Создаём временный URL для превью */
    const url = URL.createObjectURL(file);
    setSvgPreview(url);
  }, []);

  const { getRootProps: getAvatarRootProps, getInputProps: getAvatarInputProps, isDragActive: isAvatarDragActive } = useDropzone({
    onDrop: onDropAvatar,
    accept: AVATAR_MIMES,
    maxSize: 5 * 1024 * 1024,
    multiple: false,
    onDropRejected: (rejections) => {
      const rejection = rejections[0];
      if (rejection?.errors[0]?.code === "file-too-large") {
        setError("Файл слишком большой (максимум 5МБ)");
      } else {
        setError("Аватар: допускается только JPEG, PNG, WEBP");
      }
    },
  });

  const { getRootProps: getSvgRootProps, getInputProps: getSvgInputProps, isDragActive: isSvgDragActive } = useDropzone({
    onDrop: onDropSvg,
    accept: { "image/svg+xml": [".svg"] },
    maxSize: 2 * 1024 * 1024,
    multiple: false,
    onDropRejected: (rejections) => {
      const rejection = rejections[0];
      if (rejection?.errors[0]?.code === "file-too-large") {
        setError("SVG файл слишком большой (максимум 2МБ)");
      } else {
        setError("Допускается только формат SVG");
      }
    },
  });

  /**
   * Загрузка аватара и обновление профиля.
   */
  const handleSaveAvatar = async () => {
    if (!selectedFile || !user) return;

    setIsUploading(true);
    setError(null);

    try {
      const uploadResponse = await uploadAvatar(selectedFile);
      if (!uploadResponse.success || !uploadResponse.data) {
        throw new Error("Не удалось загрузить аватар");
      }

      const avatarUrl = uploadResponse.data.url;
      const profileResponse = await updateProfile({ avatarUrl });
      if (!profileResponse.success || !profileResponse.data) {
        throw new Error("Не удалось обновить профиль");
      }

      setUser({ ...user, avatarUrl });
      setPreview(null);
      setSelectedFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки");
    } finally {
      setIsUploading(false);
    }
  };

  /**
   * Загрузка SVG-темы.
   */
  const handleSaveSvg = async () => {
    if (!svgFile || !user) return;

    /** Дополнительная проверка на клиенте */
    if (!isValidSvgFile(svgFile)) {
      setError("Допускается только формат SVG");
      return;
    }

    setIsSvgUploading(true);
    setError(null);

    try {
      /** Чтение файла и проверка содержимого на наличие <svg */
      const text = await svgFile.text();
      if (!text.includes("<svg")) {
        throw new Error("Файл не содержит валидный SVG");
      }

      const uploadRes = await uploadAttachment(svgFile);
      if (!uploadRes.success || !uploadRes.data) throw new Error("Ошибка загрузки SVG");

      const profileRes = await updateProfile({ profileThemeSvg: uploadRes.data.url });
      if (!profileRes.success || !profileRes.data) throw new Error("Ошибка обновления профиля");

      setUser({ ...user, profileThemeSvg: uploadRes.data.url });
      setSvgFile(null);
      if (svgPreview) {
        URL.revokeObjectURL(svgPreview);
        setSvgPreview(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setIsSvgUploading(false);
    }
  };

  /**
   * Удаление текущей SVG-темы.
   */
  const handleRemoveSvg = async () => {
    if (!user) return;

    setIsSvgUploading(true);
    setError(null);

    try {
      const profileRes = await updateProfile({ profileThemeSvg: null });
      if (!profileRes.success) throw new Error("Ошибка удаления темы");

      setUser({ ...user, profileThemeSvg: null });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setIsSvgUploading(false);
    }
  };

  /** Сброс стейта при закрытии */
  const handleClose = () => {
    setPreview(null);
    setSelectedFile(null);
    setError(null);
    setSvgFile(null);
    if (svgPreview) {
      URL.revokeObjectURL(svgPreview);
      setSvgPreview(null);
    }
    closeModal();
  };

  /** Отмена выбранного файла аватара */
  const clearPreview = () => {
    setPreview(null);
    setSelectedFile(null);
    setError(null);
  };

  /** Отмена выбранного SVG */
  const clearSvgPreview = () => {
    setSvgFile(null);
    if (svgPreview) {
      URL.revokeObjectURL(svgPreview);
      setSvgPreview(null);
    }
    setError(null);
  };

  /** Текущий аватар или превью */
  const displayAvatar = preview || user?.avatarUrl;

  /** Текущая тема или превью нового SVG */
  const currentSvgUrl = svgPreview || user?.profileThemeSvg;
  const hasSvgTheme = !!user?.profileThemeSvg;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Настройки профиля</DialogTitle>
          <DialogDescription>Измените аватар и тему профиля</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center" style={{ gap: "24px", marginTop: "16px" }}>
          {/* ===== Аватар ===== */}
          <div className="relative">
            <div
              {...getAvatarRootProps()}
              className={`
                relative cursor-pointer rounded-full overflow-hidden
                border-2 border-dashed transition-all duration-200
                ${isAvatarDragActive
                  ? "border-primary bg-primary/10 scale-105"
                  : "border-border hover:border-primary/50"
                }
              `}
              style={{ width: "100px", height: "100px" }}
            >
              <input {...getAvatarInputProps()} />

              {displayAvatar ? (
                <img
                  src={displayAvatar}
                  alt="Аватар"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-muted">
                  <UserIcon className="w-10 h-10 text-muted-foreground" />
                </div>
              )}

              {/* Оверлей при наведении */}
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                <Upload className="w-5 h-5 text-white" />
              </div>
            </div>

            {/* Кнопка очистки превью */}
            {preview && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  clearPreview();
                }}
                className="absolute -top-1 -right-1 rounded-full bg-destructive text-destructive-foreground p-1 hover:scale-110 transition-transform"
                style={{ width: "22px", height: "22px" }}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Имя и email */}
          <div className="text-center">
            <p className="text-lg font-semibold text-foreground">{user?.username}</p>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            JPEG, PNG, WEBP до 5МБ. SVG не допускается для аватара.
          </p>

          {/* Кнопка сохранения аватара */}
          {selectedFile && (
            <button
              type="button"
              onClick={handleSaveAvatar}
              disabled={isUploading}
              className="w-full rounded-lg font-medium text-white transition-all duration-200 disabled:opacity-50 cursor-pointer"
              style={{ padding: "10px 16px", background: "var(--primary)" }}
            >
              {isUploading ? (
                <span className="flex items-center justify-center" style={{ gap: "8px" }}>
                  <div className="rounded-full border-2 border-white/30 border-t-white animate-spin" style={{ width: "16px", height: "16px" }} />
                  Загрузка...
                </span>
              ) : (
                "Сохранить аватар"
              )}
            </button>
          )}

          {/* ===== Разделитель ===== */}
          <div className="w-full h-px bg-border" />

          {/* ===== SVG-тема профиля ===== */}
          <div className="w-full">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">Тема профиля</span>
              </div>

              {/* Кнопка удаления текущей темы */}
              {hasSvgTheme && !svgFile && (
                <button
                  type="button"
                  onClick={handleRemoveSvg}
                  disabled={isSvgUploading}
                  className="text-xs text-muted-foreground hover:text-red-400 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Удалить
                </button>
              )}
            </div>

            {/* Dropzone для SVG (по аналогии с аватаром) */}
            {(!hasSvgTheme || svgFile) && (
              <div
                {...getSvgRootProps()}
                className={`
                  relative cursor-pointer rounded-xl overflow-hidden
                  border-2 border-dashed transition-all duration-200
                  ${isSvgDragActive
                    ? "border-primary bg-primary/10"
                    : "border-border hover:border-primary/50"
                  }
                `}
                style={{ height: "120px" }}
              >
                <input {...getSvgInputProps()} />

                {currentSvgUrl ? (
                  <SvgThemeRenderer
                    svgUrl={currentSvgUrl}
                    style={{ width: "100%", height: "100%", pointerEvents: "none" }}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Upload className="w-6 h-6" />
                    <span className="text-xs">SVG-файл (до 2МБ)</span>
                  </div>
                )}

                {/* Оверлей при наведении */}
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                  <Upload className="w-6 h-6 text-white" />
                </div>
              </div>
            )}

            {/* Превью текущей темы (когда тема уже есть и новый SVG не выбран) */}
            {hasSvgTheme && !svgFile && (
              <div className="rounded-xl overflow-hidden border border-border" style={{ height: "120px" }}>
                <SvgThemeRenderer
                  svgUrl={user!.profileThemeSvg!}
                  style={{ width: "100%", height: "100%", pointerEvents: "none" }}
                />
              </div>
            )}

            {/* Кнопки: отмена + загрузить (когда выбран новый SVG) */}
            {svgFile && (
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  onClick={clearSvgPreview}
                  className="flex-1 h-9 text-sm font-medium rounded-lg bg-[#2b2d33] text-muted-foreground hover:bg-[#35363c] hover:text-foreground transition-all cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={handleSaveSvg}
                  disabled={isSvgUploading}
                  className="flex-1 h-9 text-sm font-semibold rounded-lg bg-primary text-white hover:bg-primary/90 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {isSvgUploading ? "..." : "Загрузить тему"}
                </button>
              </div>
            )}

            <p className="text-xs text-muted-foreground mt-2">
              Только SVG. Будет отображаться как анимированный баннер в карточке профиля и рядом с ником.
            </p>
          </div>

          {/* ===== Ошибка ===== */}
          {error && (
            <p className="text-sm text-destructive text-center w-full">{error}</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
