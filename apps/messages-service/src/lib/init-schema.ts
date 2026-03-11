/**
 * Скрипт инициализации схемы ScyllaDB
 *
 * Создаёт keyspace и таблицу messages при запуске сервиса.
 * Используется стратегия IF NOT EXISTS для идемпотентности:
 * скрипт безопасно выполняется многократно.
 *
 * Схема оптимизирована для основного паттерна запроса:
 * "получить последние N сообщений канала" (partition key: channel_id,
 * clustering key: id DESC).
 *
 * @module lib/init-schema
 */

import { scyllaClient } from "./scylla";
import { config } from "../config";

/**
 * CQL-запрос создания keyspace.
 *
 * SimpleStrategy с replication_factor=1 для локальной разработки.
 * В production следует использовать NetworkTopologyStrategy
 * с replication_factor >= 3.
 */
const CREATE_KEYSPACE_CQL = `
  CREATE KEYSPACE IF NOT EXISTS ${config.scyllaKeyspace}
  WITH replication = {
    'class': 'SimpleStrategy',
    'replication_factor': 1
  }
`;

/**
 * CQL-запрос создания таблицы сообщений.
 *
 * Структура Primary Key:
 * - Partition Key: channel_id -- группирует сообщения по каналу
 * - Clustering Key: id (timeuuid) -- сортирует по времени (DESC)
 *
 * Clustering Order DESC обеспечивает O(1) доступ к последним сообщениям.
 * timeuuid генерируется через now() при вставке, что гарантирует
 * уникальность и временную сортировку.
 */
const CREATE_MESSAGES_TABLE_CQL = `
  CREATE TABLE IF NOT EXISTS ${config.scyllaKeyspace}.messages (
    channel_id uuid,
    id timeuuid,
    user_id uuid,
    content text,
    created_at timestamp,
    PRIMARY KEY (channel_id, id)
  ) WITH CLUSTERING ORDER BY (id DESC)
`;

/**
 * Инициализирует схему ScyllaDB.
 *
 * Выполняет последовательно:
 * 1. Создание keyspace (IF NOT EXISTS)
 * 2. Создание таблицы messages (IF NOT EXISTS)
 *
 * Функция идемпотентна -- безопасно вызывать при каждом запуске.
 *
 * @throws Error -- при ошибке выполнения CQL-запросов
 */
export async function initScyllaSchema(): Promise<void> {
  console.log("ScyllaDB: инициализация схемы...");

  /** Шаг 1: Создание keyspace */
  await scyllaClient.execute(CREATE_KEYSPACE_CQL);
  console.log(`ScyllaDB: keyspace "${config.scyllaKeyspace}" готов`);

  /** Шаг 2: Создание таблицы messages */
  await scyllaClient.execute(CREATE_MESSAGES_TABLE_CQL);
  console.log("ScyllaDB: таблица messages готова");

  console.log("ScyllaDB: инициализация схемы завершена");
}
