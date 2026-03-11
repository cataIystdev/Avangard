/**
 * Модуль работы с паролями
 *
 * Обёртка над встроенным API `Bun.password` для хэширования и верификации
 * паролей пользователей. Использует алгоритм argon2id — один из наиболее
 * надёжных алгоритмов хэширования паролей на сегодняшний день.
 *
 * @module lib/password
 */

/**
 * Хэширует пароль с использованием алгоритма argon2id.
 *
 * Параметры argon2id:
 * - memoryCost: 65536 (64 MB) — объём используемой памяти
 * - timeCost: 2 — количество итераций
 *
 * Эти параметры обеспечивают баланс между безопасностью и производительностью
 * для веб-приложений.
 *
 * @param password - Исходный пароль в открытом виде
 * @returns Хэш пароля (строка в формате argon2id)
 *
 * @example
 * ```typescript
 * const hash = await hashPassword("MySecurePassword123!");
 * // "$argon2id$v=19$m=65536,t=2,p=1$..."
 * ```
 */
export async function hashPassword(password: string): Promise<string> {
  return Bun.password.hash(password, {
    algorithm: "argon2id",
    memoryCost: 65536,
    timeCost: 2,
  });
}

/**
 * Проверяет соответствие пароля сохранённому хэшу.
 *
 * Использует `Bun.password.verify()`, который автоматически определяет
 * параметры алгоритма из хэша и выполняет сравнение в constant-time
 * (защита от timing-атак).
 *
 * @param password - Пароль для проверки (в открытом виде)
 * @param hash - Сохранённый хэш пароля (из БД)
 * @returns `true`, если пароль соответствует хэшу, иначе `false`
 *
 * @example
 * ```typescript
 * const isValid = await verifyPassword("MySecurePassword123!", storedHash);
 * if (!isValid) throw new Error("Неверный пароль");
 * ```
 */
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return Bun.password.verify(password, hash);
}
