/**
 * Клиент ScyllaDB
 *
 * Используется для сохранения ответов AI-бота в истории сообщений.
 * Формат таблицы идентичен тому, что использует messages-service.
 *
 * @module lib/scylla
 */

import { Client } from "cassandra-driver";
import { config } from "../config";

export const scyllaClient = new Client({
  contactPoints: config.scyllaContactPoints,
  localDataCenter: config.scyllaDatacenter,
  keyspace: config.scyllaKeyspace,
});

export async function connectScylla(): Promise<void> {
  try {
    await scyllaClient.connect();
    console.log("ScyllaDB connected");
  } catch (error) {
    console.error("Failed to connect to ScyllaDB:", error);
    process.exit(1);
  }
}
