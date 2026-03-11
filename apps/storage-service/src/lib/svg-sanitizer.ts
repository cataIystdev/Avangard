/**
 * Утилита для безопасной очистки SVG-файлов
 *
 * @module lib/svg-sanitizer
 */

import DOMPurify from "dompurify";
import { JSDOM } from "jsdom";

/**
 * Инициализируем DOMPurify с виртуальным DOM от JSDOM (т.к. мы в Node.js)
 */
const window = new JSDOM("").window;
const purify = DOMPurify(window as any);

/**
 * Очищает SVG-строку от потенциально опасных тегов и атрибутов (XSS).
 *
 * @param svgContent Исходная строка с SVG
 * @returns Очищенная строка с SVG
 */
export function sanitizeSvg(svgContent: string): string {
  return purify.sanitize(svgContent, {
    USE_PROFILES: { svg: true }, // Разрешаем SVG теги
    ADD_TAGS: ["svg", "path", "g", "defs", "circle", "rect", "line", "polyline", "polygon", "text", "style", "linearGradient", "radialGradient", "stop"],
    ADD_ATTR: ["viewBox", "width", "height", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "d", "transform", "cx", "cy", "r", "x", "y", "x1", "y1", "x2", "y2", "points", "font-family", "font-size", "text-anchor", "id", "class"],
    FORBID_TAGS: ["script", "iframe", "object", "embed", "link"], // Строго запрещаем скрипты
    FORBID_ATTR: ["onmouseover", "onload", "onerror", "onclick"], // Запрещаем inline-обработчики
  });
}

/**
 * Валидирует, что файл действительно является SVG (базовая проверка)
 *
 * @param content Содержимое файла
 */
export function isSvg(content: string): boolean {
  const trimmed = content.trim().toLowerCase();
  return trimmed.startsWith("<svg") || trimmed.includes("<svg");
}
