/**
 * CQL-клиент для ScyllaDB
 *
 * Создаёт и экспортирует singleton-экземпляр cassandra-driver Client
 * для выполнения CQL-запросов к ScyllaDB.
 *
 * ScyllaDB полностью совместима с CQL-протоколом Apache Cassandra,
 * поэтому используется стандартная библиотека cassandra-driver.
 *
 * @module lib/scylla
 */

import cassandra from "cassandra-driver";
import { config } from "../config";

/**
 * Singleton CQL-клиент для подключения к ScyllaDB.
 *
 * Параметры подключения:
 * - contactPoints: хосты ScyllaDB из конфигурации
 * - localDataCenter: "datacenter1" (стандартное значение для single-node)
 * - keyspace: подключается к keyspace после его создания через init-schema
 *
 * Клиент автоматически управляет пулом соединений и повторными подключениями.
 */
export const scyllaClient = new cassandra.Client({
  contactPoints: config.scyllaHosts,
  localDataCenter: "datacenter1",
  protocolOptions: {
    port: 9042,
  },
});

/**
 * Клиент с привязкой к keyspace.
 *
 * Используется после успешной инициализации keyspace и таблиц.
 * Все запросы к таблице messages выполняются через этот клиент.
 */
export const scyllaKeyspaceClient = new cassandra.Client({
  contactPoints: config.scyllaHosts,
  localDataCenter: "datacenter1",
  keyspace: config.scyllaKeyspace,
  protocolOptions: {
    port: 9042,
  },
});

/**
 * Подключение к ScyllaDB.
 *
 * Вызывается при запуске сервиса для проверки доступности кластера.
 * При ошибке подключения -- логирует ошибку и прерывает запуск.
 */
export async function connectScylla(): Promise<void> {
  try {
    await scyllaClient.connect();
    console.log("ScyllaDB: подключение установлено (без keyspace)");
  } catch (error) {
    console.error("ScyllaDB: ошибка подключения:", error);
    throw error;
  }
}

/**
 * Подключение к ScyllaDB с привязкой к keyspace.
 *
 * Вызывается ПОСЛЕ инициализации keyspace через init-schema.
 */
export async function connectScyllaKeyspace(): Promise<void> {
  try {
    await scyllaKeyspaceClient.connect();
    console.log(
      `ScyllaDB: подключение к keyspace "${config.scyllaKeyspace}" установлено`
    );
  } catch (error) {
    console.error("ScyllaDB: ошибка подключения к keyspace:", error);
    throw error;
  }
}

/**
 * Корректное завершение подключений к ScyllaDB.
 */
export async function disconnectScylla(): Promise<void> {
  await scyllaClient.shutdown();
  await scyllaKeyspaceClient.shutdown();
  console.log("ScyllaDB: подключения закрыты");
}
