/**
 * Утилиты для работы с битовыми масками прав доступа
 *
 * Все функции принимают маски в формате string (как от API)
 * или bigint и возвращают string для отправки обратно.
 *
 * @module utils/permissionUtils
 */

import type { TriState } from "@/types/permissions";

/**
 * Преобразование маски в bigint.
 *
 * API возвращает permissions как string, для побитовых операций
 * необходимо конвертировать через BigInt().
 *
 * @param mask - Маска в формате string или bigint
 * @returns bigint значение маски
 */
export function toBigInt(mask: string | bigint): bigint {
  if (typeof mask === "bigint") return mask;
  try {
    return BigInt(mask);
  } catch {
    return 0n;
  }
}

/**
 * Проверка наличия конкретного бита прав в маске.
 *
 * @param mask - Маска прав (string от API или bigint)
 * @param permission - Проверяемый бит
 * @returns true, если бит установлен
 */
export function hasPermission(
  mask: string | bigint,
  permission: bigint
): boolean {
  const m = toBigInt(mask);
  return (m & permission) === permission;
}

/**
 * Установка бита права в маске.
 *
 * @param mask - Текущая маска прав
 * @param permission - Бит для установки
 * @returns Обновленная маска как string
 */
export function addPermission(
  mask: string | bigint,
  permission: bigint
): string {
  const m = toBigInt(mask);
  return (m | permission).toString();
}

/**
 * Снятие бита права с маски.
 *
 * @param mask - Текущая маска прав
 * @param permission - Бит для снятия
 * @returns Обновленная маска как string
 */
export function removePermission(
  mask: string | bigint,
  permission: bigint
): string {
  const m = toBigInt(mask);
  return (m & ~permission).toString();
}

/**
 * Переключение бита права в маске.
 *
 * Если бит установлен -- снимает, если снят -- устанавливает.
 *
 * @param mask - Текущая маска прав
 * @param permission - Бит для переключения
 * @returns Обновленная маска как string
 */
export function togglePermission(
  mask: string | bigint,
  permission: bigint
): string {
  if (hasPermission(mask, permission)) {
    return removePermission(mask, permission);
  }
  return addPermission(mask, permission);
}

/**
 * Определение 3-позиционного состояния бита в overwrite.
 *
 * Логика:
 * - Бит в deny -> DENY
 * - Бит в allow -> ALLOW
 * - Нигде -> DEFAULT
 *
 * @param allow - Маска allow (string)
 * @param deny - Маска deny (string)
 * @param permission - Проверяемый бит
 * @returns Текущее состояние: DENY, DEFAULT или ALLOW
 */
export function getTriState(
  allow: string | bigint,
  deny: string | bigint,
  permission: bigint
): TriState {
  if (hasPermission(deny, permission)) return "DENY";
  if (hasPermission(allow, permission)) return "ALLOW";
  return "DEFAULT";
}

/**
 * Установка 3-позиционного состояния бита в overwrite.
 *
 * Обновляет пару allow/deny масок:
 * - DENY: устанавливает бит в deny, снимает из allow
 * - DEFAULT: снимает бит из обеих масок
 * - ALLOW: устанавливает бит в allow, снимает из deny
 *
 * @param allow - Текущая маска allow
 * @param deny - Текущая маска deny
 * @param permission - Целевой бит
 * @param state - Новое состояние
 * @returns Обновленные маски { allow, deny }
 */
export function setTriState(
  allow: string | bigint,
  deny: string | bigint,
  permission: bigint,
  state: TriState
): { allow: string; deny: string } {
  let a = toBigInt(allow);
  let d = toBigInt(deny);

  switch (state) {
    case "DENY":
      d = d | permission;
      a = a & ~permission;
      break;
    case "DEFAULT":
      d = d & ~permission;
      a = a & ~permission;
      break;
    case "ALLOW":
      a = a | permission;
      d = d & ~permission;
      break;
  }

  return { allow: a.toString(), deny: d.toString() };
}
