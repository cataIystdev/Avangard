/**
 * Конфигурация AI Bot Service
 *
 * @module config
 */

export const config = {
  /** Порт сервиса */
  port: parseInt(process.env.AI_BOT_SERVICE_PORT ?? "3009", 10),

  /** OnlySq API Key */
  onlySqApiKey: process.env.ONLYSQ_API_KEY ?? "",

  /** Redis URL для Pub/Sub */
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6380",

  /** ScyllaDB (Messages) */
  scyllaContactPoints: (process.env.SCYLLA_CONTACT_POINTS ?? "localhost").split(","),
  scyllaDatacenter: process.env.SCYLLA_DATACENTER ?? "datacenter1",
  scyllaKeyspace: process.env.SCYLLA_KEYSPACE ?? "avangard_messages",
} as const;
