/**
 * Типы пользователя для фронтенда Avangard
 *
 * Дублирует серверные типы IUserPublic для использования
 * на клиенте без прямой зависимости от бэкенд-пакета @avangard/types.
 *
 * @module types/user
 */

/** Публичные данные пользователя (без чувствительных полей) */
export interface User {
  /** Уникальный идентификатор (UUID v4) */
  id: string;
  /** Имя пользователя */
  username: string;
  /** Электронная почта */
  email: string;
  /** Ссылка на аватар (может отсутствовать) */
  avatarUrl: string | null;
  /** URL кастомной SVG-темы профиля (может отсутствовать) */
  profileThemeSvg: string | null;
  /** Дата создания аккаунта */
  createdAt: string;
}
