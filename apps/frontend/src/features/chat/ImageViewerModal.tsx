/**
 * Модалка просмотра изображений
 *
 * Функционал:
 * - Полноэкранный просмотр изображения
 * - Зум колёсиком мыши и кнопками +/-
 * - Перетаскивание при зуме
 * - Кнопка скачивания
 * - Закрытие по Escape, по клику на оверлей, по кнопке ✕
 *
 * @module features/chat/ImageViewerModal
 */

import { useState, useRef, useCallback, useEffect } from "react";
import { X, Download, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

interface ImageViewerModalProps {
  /** URL изображения */
  src: string;
  /** Alt-текст */
  alt?: string;
  /** Функция закрытия */
  onClose: () => void;
}

/**
 * Модальное окно просмотра изображения с зумом и перетаскиванием.
 */
export function ImageViewerModal({ src, alt = "Изображение", onClose }: ImageViewerModalProps) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const posStart = useRef({ x: 0, y: 0 });
  const imgContainerRef = useRef<HTMLDivElement>(null);

  /** Закрытие по Escape */
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  /** Zoom колёсиком мыши */
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setScale((prev) => {
      const delta = e.deltaY > 0 ? -0.15 : 0.15;
      return Math.min(Math.max(prev + delta, 0.25), 5);
    });
  }, []);

  /** Начало перетаскивания */
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (scale <= 1) return; // Нет перетаскивания при масштабе 1
    e.preventDefault();
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    posStart.current = { ...position };
  }, [scale, position]);

  /** Перетаскивание */
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: posStart.current.x + (e.clientX - dragStart.current.x),
      y: posStart.current.y + (e.clientY - dragStart.current.y),
    });
  }, [isDragging]);

  /** Конец перетаскивания */
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  /** Сброс зума */
  const resetZoom = useCallback(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, []);

  /** Скачивание изображения (fetch → proxy fallback для CORS) */
  const handleDownload = useCallback(async () => {
    const filename = src.split("/").pop()?.split("?")[0] || "image.png";

    /**
     * Вспомогательная функция: blob → download.
     */
    const downloadBlob = (blob: Blob, name: string) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };

    // Попытка 1: прямой fetch (same-origin, CORS-enabled)
    try {
      const response = await fetch(src, { mode: "cors" });
      if (response.ok) {
        const blob = await response.blob();
        downloadBlob(blob, filename);
        return;
      }
    } catch {
      // CORS blocked — fallback ниже
    }

    // Попытка 2: Backend proxy (обход CORS)
    try {
      const token = localStorage.getItem("_avangard_access_token");
      const proxyUrl = `/api/v1/proxy/download?url=${encodeURIComponent(src)}`;
      const response = await fetch(proxyUrl, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (response.ok) {
        const blob = await response.blob();
        downloadBlob(blob, filename);
        return;
      }
    } catch {
      // Proxy failed
    }
  }, [src]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.85)" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Панель управления */}
      <div
        className="fixed top-0 left-0 right-0 flex items-center justify-between z-[60]"
        style={{ padding: "12px 16px" }}
      >
        {/* Зум-контролы */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setScale((s) => Math.max(s - 0.25, 0.25))}
            className="rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors"
            style={{ padding: "8px" }}
            title="Уменьшить"
          >
            <ZoomOut style={{ width: "18px", height: "18px" }} />
          </button>

          <button
            onClick={resetZoom}
            className="rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors text-sm font-medium"
            style={{ padding: "6px 12px", minWidth: "56px" }}
            title="Сбросить масштаб"
          >
            {Math.round(scale * 100)}%
          </button>

          <button
            onClick={() => setScale((s) => Math.min(s + 0.25, 5))}
            className="rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors"
            style={{ padding: "8px" }}
            title="Увеличить"
          >
            <ZoomIn style={{ width: "18px", height: "18px" }} />
          </button>

          <button
            onClick={resetZoom}
            className="rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors"
            style={{ padding: "8px", marginLeft: "4px" }}
            title="Сбросить"
          >
            <RotateCcw style={{ width: "18px", height: "18px" }} />
          </button>
        </div>

        {/* Правая часть: скачать + закрыть */}
        <div className="flex items-center gap-1">
          <button
            onClick={handleDownload}
            className="rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors"
            style={{ padding: "8px" }}
            title="Скачать"
          >
            <Download style={{ width: "18px", height: "18px" }} />
          </button>

          <button
            onClick={onClose}
            className="rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors"
            style={{ padding: "8px" }}
            title="Закрыть"
          >
            <X style={{ width: "18px", height: "18px" }} />
          </button>
        </div>
      </div>

      {/* Изображение */}
      <div
        ref={imgContainerRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        style={{
          cursor: scale > 1 ? (isDragging ? "grabbing" : "grab") : "default",
          transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
          transition: isDragging ? "none" : "transform 0.2s ease-out",
          userSelect: "none",
        }}
      >
        <img
          src={src}
          alt={alt}
          className="rounded-md"
          style={{
            maxWidth: "90vw",
            maxHeight: "85vh",
            objectFit: "contain",
          }}
          draggable={false}
        />
      </div>
    </div>
  );
}
