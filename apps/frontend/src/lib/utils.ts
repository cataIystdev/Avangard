/**
 * Утилита для объединения CSS-классов
 *
 * Комбинирует clsx (условные классы) и tailwind-merge
 * (разрешение конфликтов Tailwind-утилит).
 *
 * @module lib/utils
 */

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Объединяет CSS-классы с разрешением конфликтов Tailwind.
 *
 * @param inputs - Классы (строки, массивы, объекты условий)
 * @returns Результирующая строка классов
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
