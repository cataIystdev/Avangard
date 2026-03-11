/**
 * Безопасный рендерер SVG-тем профиля
 *
 * Загружает внешний SVG по URL и рендерит его inline,
 * обеспечивая CSS изоляцию и сохранение анимаций.
 *
 * Использует fetch + DOMParser вместо dangerouslySetInnerHTML
 * для минимизации XSS-рисков.
 *
 * @module components/SvgThemeRenderer
 */

import { useState, useEffect, useRef, memo } from "react";

/** Свойства компонента */
interface SvgThemeRendererProps {
  /** URL SVG файла */
  svgUrl: string;
  /** CSS класс для контейнера */
  className?: string;
  /** Inline стиль для контейнера */
  style?: React.CSSProperties;
}

/**
 * Компонент рендеринга SVG-темы.
 *
 * Загружает SVG по URL, парсит и вставляет в DOM.
 * Оборачивает в контейнер с isolation для предотвращения
 * конфликтов со стилями приложения.
 */
export const SvgThemeRenderer = memo(function SvgThemeRenderer({
  svgUrl,
  className = "",
  style = {},
}: SvgThemeRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!svgUrl || !containerRef.current) return;

    const controller = new AbortController();

    fetch(svgUrl, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("SVG fetch failed");
        return res.text();
      })
      .then((svgText) => {
        if (!containerRef.current) return;

        /** Парсинг SVG */
        const parser = new DOMParser();
        const doc = parser.parseFromString(svgText, "image/svg+xml");
        const svgElement = doc.querySelector("svg");

        if (!svgElement) {
          setError(true);
          return;
        }

        /** Очистка потенциально опасных элементов */
        const scripts = svgElement.querySelectorAll("script, foreignObject");
        scripts.forEach((el) => el.remove());

        /** Удаление обработчиков событий */
        const allElements = svgElement.querySelectorAll("*");
        allElements.forEach((el) => {
          const attrs = [...el.attributes];
          attrs.forEach((attr) => {
            if (attr.name.startsWith("on")) {
              el.removeAttribute(attr.name);
            }
          });
        });

        /** Установка полного размера SVG */
        svgElement.setAttribute("width", "100%");
        svgElement.setAttribute("height", "100%");
        svgElement.style.display = "block";

        /** Вставка */
        containerRef.current.innerHTML = "";
        containerRef.current.appendChild(svgElement);
        setError(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });

    return () => controller.abort();
  }, [svgUrl]);

  if (error) return null;

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        isolation: "isolate",
        overflow: "hidden",
        pointerEvents: "none",
        ...style,
      }}
    />
  );
});
