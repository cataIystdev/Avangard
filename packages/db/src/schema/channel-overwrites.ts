/**
 * Схема таблицы переопределений прав для каналов
 *
 * Определяет структуру таблицы `channel_overwrites` в PostgreSQL через Drizzle ORM.
 * Переопределения позволяют изменять права конкретной роли или участника
 * на уровне отдельного канала, перекрывая базовые и категорийные права.
 *
 * Каждая запись содержит два поля-маски:
 * - allow: биты, которые явно разрешены (добавляются к базовым правам)
 * - deny: биты, которые явно запрещены (снимаются с базовых прав)
 *
 * Связи:
 * - channel_id -> channels.id (CASCADE)
 *
 * @module schema/channel-overwrites
 */

import {
  pgTable,
  uuid,
  varchar,
  bigint,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { channels } from "./channels";

/**
 * Допустимые типы субъекта переопределения.
 *
 * - ROLE: переопределение для роли
 * - MEMBER: переопределение для конкретного пользователя
 */
export const SUBJECT_TYPES = ["ROLE", "MEMBER"] as const;

/**
 * Таблица `channel_overwrites` -- переопределения прав на уровне канала.
 *
 * | Поле         | Тип        | Ограничения                | Описание                  |
 * |:------------ |:---------- |:-------------------------- |:------------------------- |
 * | id           | uuid       | PK, gen_random_uuid()      | Уникальный ID             |
 * | channel_id   | uuid       | FK -> channels.id CASC, NN | Целевой канал             |
 * | subject_id   | uuid       | NN                         | ID роли или пользователя  |
 * | subject_type | varchar(10)| NN                         | Тип: ROLE или MEMBER      |
 * | allow        | bigint     | Default 0, NN              | Разрешенные биты          |
 * | deny         | bigint     | Default 0, NN              | Запрещенные биты          |
 */
export const channelOverwrites = pgTable(
  "channel_overwrites",
  {
    /**
     * Уникальный идентификатор переопределения.
     */
    id: uuid("id").defaultRandom().primaryKey(),

    /**
     * Идентификатор канала, для которого действует переопределение.
     * При удалении канала все его переопределения удаляются каскадно.
     */
    channelId: uuid("channel_id")
      .references(() => channels.id, { onDelete: "cascade" })
      .notNull(),

    /**
     * Идентификатор субъекта переопределения.
     * Может ссылаться на roles.id (если subject_type = 'ROLE')
     * или на users.id (если subject_type = 'MEMBER').
     * Внешний ключ не задается на уровне БД из-за полиморфности.
     */
    subjectId: uuid("subject_id").notNull(),

    /**
     * Тип субъекта: ROLE или MEMBER.
     * Определяет интерпретацию поля subject_id.
     */
    subjectType: varchar("subject_type", { length: 10 }).notNull(),

    /**
     * Битовая маска явно разрешенных прав.
     * Биты из этой маски добавляются к базовым правам (base | allow).
     */
    allow: bigint("allow", { mode: "number" }).default(0).notNull(),

    /**
     * Битовая маска явно запрещенных прав.
     * Биты из этой маски снимаются с базовых прав (base & ~deny).
     */
    deny: bigint("deny", { mode: "number" }).default(0).notNull(),
  },
  (table) => [
    /**
     * Уникальный индекс: один субъект не может иметь два переопределения
     * для одного канала. При повторном назначении используется UPSERT.
     */
    uniqueIndex("channel_overwrites_channel_subject_idx").on(
      table.channelId,
      table.subjectId
    ),

    /**
     * Индекс для быстрого получения всех переопределений канала.
     */
    index("channel_overwrites_channel_id_idx").on(table.channelId),
  ]
);

/**
 * Тип данных для операции INSERT в таблицу `channel_overwrites`.
 */
export type NewChannelOverwrite = typeof channelOverwrites.$inferInsert;

/**
 * Тип данных для операции SELECT из таблицы `channel_overwrites`.
 */
export type ChannelOverwrite = typeof channelOverwrites.$inferSelect;
