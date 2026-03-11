/**
 * Бизнес-логика управления переопределениями прав (Overwrites)
 *
 * Содержит функции для создания, обновления и удаления
 * переопределений прав доступа на уровне каналов и категорий.
 *
 * Переопределения используют механизм UPSERT:
 * если переопределение для данного субъекта уже существует,
 * оно обновляется, иначе создается новое.
 *
 * @module services/overwrite
 */

import {
  db,
  channelOverwrites,
  categoryOverwrites,
  channels,
  categories,
  eq,
  and,
} from "@avangard/db";
import type { IOverwrite } from "@avangard/types";
import { ChannelNotFoundError, CategoryNotFoundError } from "../errors";

/**
 * Тип записи переопределения из БД.
 */
interface OverwriteRow {
  id: string;
  subjectId: string;
  subjectType: string;
  allow: number;
  deny: number;
}

/**
 * Преобразование записи переопределения в публичный интерфейс.
 *
 * @param row - Запись переопределения из БД
 * @param targetId - Идентификатор канала или категории
 * @returns Публичные данные переопределения
 */
function toIOverwrite(row: OverwriteRow, targetId: string): IOverwrite {
  return {
    id: row.id,
    targetId,
    subjectId: row.subjectId,
    subjectType: row.subjectType as IOverwrite["subjectType"],
    allow: String(row.allow),
    deny: String(row.deny),
  };
}

/**
 * Создание или обновление переопределения прав для канала.
 *
 * Использует UPSERT: если для данного канала и субъекта уже
 * существует переопределение, обновляются поля allow и deny.
 *
 * @param channelId - Идентификатор канала
 * @param subjectId - Идентификатор роли или пользователя
 * @param subjectType - Тип субъекта: 'ROLE' или 'MEMBER'
 * @param allow - Разрешенные биты прав (строка bigint)
 * @param deny - Запрещенные биты прав (строка bigint)
 * @returns Созданное или обновленное переопределение
 * @throws ChannelNotFoundError -- если канал не найден
 */
export async function upsertChannelOverwrite(
  channelId: string,
  subjectId: string,
  subjectType: string,
  allow: string,
  deny: string
): Promise<IOverwrite> {
  /** Проверка существования канала */
  const [channel] = await db
    .select({ id: channels.id })
    .from(channels)
    .where(eq(channels.id, channelId))
    .limit(1);

  if (!channel) {
    throw new ChannelNotFoundError();
  }

  /** UPSERT: вставка или обновление при конфликте (channel_id, subject_id) */
  const [result] = await db
    .insert(channelOverwrites)
    .values({
      channelId,
      subjectId,
      subjectType,
      allow: Number(allow),
      deny: Number(deny),
    })
    .onConflictDoUpdate({
      target: [channelOverwrites.channelId, channelOverwrites.subjectId],
      set: {
        allow: Number(allow),
        deny: Number(deny),
        subjectType,
      },
    })
    .returning();

  return toIOverwrite(result, channelId);
}

/**
 * Удаление переопределения прав для канала.
 *
 * @param channelId - Идентификатор канала
 * @param subjectId - Идентификатор субъекта (роли или пользователя)
 */
export async function deleteChannelOverwrite(
  channelId: string,
  subjectId: string
): Promise<void> {
  await db
    .delete(channelOverwrites)
    .where(
      and(
        eq(channelOverwrites.channelId, channelId),
        eq(channelOverwrites.subjectId, subjectId)
      )
    );
}

/**
 * Создание или обновление переопределения прав для категории.
 *
 * @param categoryId - Идентификатор категории
 * @param subjectId - Идентификатор роли или пользователя
 * @param subjectType - Тип субъекта: 'ROLE' или 'MEMBER'
 * @param allow - Разрешенные биты прав
 * @param deny - Запрещенные биты прав
 * @returns Созданное или обновленное переопределение
 * @throws CategoryNotFoundError -- если категория не найдена
 */
export async function upsertCategoryOverwrite(
  categoryId: string,
  subjectId: string,
  subjectType: string,
  allow: string,
  deny: string
): Promise<IOverwrite> {
  /** Проверка существования категории */
  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);

  if (!category) {
    throw new CategoryNotFoundError();
  }

  const [result] = await db
    .insert(categoryOverwrites)
    .values({
      categoryId,
      subjectId,
      subjectType,
      allow: Number(allow),
      deny: Number(deny),
    })
    .onConflictDoUpdate({
      target: [categoryOverwrites.categoryId, categoryOverwrites.subjectId],
      set: {
        allow: Number(allow),
        deny: Number(deny),
        subjectType,
      },
    })
    .returning();

  return toIOverwrite(result, categoryId);
}

/**
 * Удаление переопределения прав для категории.
 *
 * @param categoryId - Идентификатор категории
 * @param subjectId - Идентификатор субъекта
 */
export async function deleteCategoryOverwrite(
  categoryId: string,
  subjectId: string
): Promise<void> {
  await db
    .delete(categoryOverwrites)
    .where(
      and(
        eq(categoryOverwrites.categoryId, categoryId),
        eq(categoryOverwrites.subjectId, subjectId)
      )
    );
}

/**
 * Получение всех переопределений для канала.
 *
 * @param channelId - Идентификатор канала
 * @returns Массив переопределений
 */
export async function getChannelOverwritesList(
  channelId: string
): Promise<IOverwrite[]> {
  const rows = await db
    .select()
    .from(channelOverwrites)
    .where(eq(channelOverwrites.channelId, channelId));

  return rows.map((r) => toIOverwrite(r, channelId));
}

/**
 * Получение всех переопределений для категории.
 *
 * @param categoryId - Идентификатор категории
 * @returns Массив переопределений
 */
export async function getCategoryOverwritesList(
  categoryId: string
): Promise<IOverwrite[]> {
  const rows = await db
    .select()
    .from(categoryOverwrites)
    .where(eq(categoryOverwrites.categoryId, categoryId));

  return rows.map((r) => toIOverwrite(r, categoryId));
}
