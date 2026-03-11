/**
 * Компонент выбора цвета (ColorPicker)
 *
 * Комбинированный выбор цвета:
 * 1. Палитра предустановленных цветов ролей
 * 2. Визуальный выбор через нативный input[type=color] (RGB)
 * 3. Ручной HEX-ввод
 *
 * @module components/ColorPicker
 */

import { useState, useRef } from "react";
import { cn } from "@/lib/utils";

/** Свойства компонента ColorPicker */
interface ColorPickerProps {
  /** Текущий цвет в формате HEX (#rrggbb) */
  value: string;
  /** Обработчик изменения цвета */
  onChange: (color: string) => void;
}

/**
 * Предустановленная палитра цветов ролей (Discord-like).
 */
const PRESET_COLORS = [
  "#99aab5", "#1abc9c", "#2ecc71", "#3498db", "#9b59b6",
  "#e91e63", "#f1c40f", "#e67e22", "#e74c3c", "#95a5a6",
  "#607d8b", "#11806a", "#1f8b4c", "#206694", "#71368a",
  "#ad1457", "#c27c0e", "#a84300", "#992d22", "#979c9f",
];

/**
 * Компонент выбора цвета роли.
 *
 * Отображает:
 * - Превью текущего цвета (большой круг)
 * - Палитру из 20 предустановленных цветов
 * - Кнопку открытия визуального RGB-picker
 * - Текстовое поле для ввода HEX
 */
export function ColorPicker({ value, onChange }: ColorPickerProps) {
  const [hexInput, setHexInput] = useState(value);
  const colorInputRef = useRef<HTMLInputElement>(null);

  /**
   * Обработчик выбора предустановленного цвета.
   */
  function handlePresetClick(color: string) {
    onChange(color);
    setHexInput(color);
  }

  /**
   * Обработчик изменения через нативный color picker.
   */
  function handleNativeColorChange(e: React.ChangeEvent<HTMLInputElement>) {
    const newColor = e.target.value;
    onChange(newColor);
    setHexInput(newColor);
  }

  /**
   * Обработчик ручного HEX-ввода.
   * Валидирует формат #rrggbb.
   */
  function handleHexChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    setHexInput(raw);

    const isValid = /^#[0-9a-fA-F]{6}$/.test(raw);
    if (isValid) {
      onChange(raw.toLowerCase());
    }
  }

  /**
   * При потере фокуса -- если HEX-ввод невалиден, восстановить текущий цвет.
   */
  function handleHexBlur() {
    const isValid = /^#[0-9a-fA-F]{6}$/.test(hexInput);
    if (!isValid) {
      setHexInput(value);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Верхняя строка: превью цвета + RGB picker + HEX-ввод */}
      <div className="flex items-center gap-3">
        {/* Превью текущего цвета */}
        <button
          type="button"
          className="w-10 h-10 rounded-full border-2 border-[#4e5058] shrink-0 cursor-pointer transition-transform hover:scale-110"
          style={{ backgroundColor: value }}
          onClick={() => colorInputRef.current?.click()}
          title="Выбрать цвет"
        />

        {/* HEX-ввод */}
        <input
          type="text"
          value={hexInput}
          onChange={handleHexChange}
          onBlur={handleHexBlur}
          maxLength={7}
          className={cn(
            "w-24 px-2 py-1.5 text-sm font-mono rounded-md",
            "bg-[#1e1f22] border border-[#3b3d44] text-foreground",
            "focus:outline-none focus:ring-1 focus:ring-primary",
            "transition-colors"
          )}
          placeholder="#99aab5"
        />

        {/* Кнопка нативного color picker */}
        <button
          type="button"
          onClick={() => colorInputRef.current?.click()}
          className={cn(
            "px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer",
            "bg-[#4e5058]/30 hover:bg-[#4e5058]/50 text-[#b5bac1]"
          )}
        >
          RGB
        </button>

        {/* Скрытый нативный input[type=color] */}
        <input
          ref={colorInputRef}
          type="color"
          value={value}
          onChange={handleNativeColorChange}
          className="sr-only"
          tabIndex={-1}
        />
      </div>

      {/* Палитра предустановленных цветов */}
      <div className="flex flex-wrap gap-1.5">
        {PRESET_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => handlePresetClick(color)}
            className={cn(
              "w-7 h-7 rounded-full cursor-pointer transition-all duration-150",
              "hover:scale-110 hover:ring-2 hover:ring-white/30",
              value === color && "ring-2 ring-white scale-110"
            )}
            style={{ backgroundColor: color }}
            title={color}
          />
        ))}
      </div>
    </div>
  );
}
