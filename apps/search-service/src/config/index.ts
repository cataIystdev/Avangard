/**
 * Конфигурация Search Service
 *
 * @module config
 */

export const config = {
  port: parseInt(process.env.SEARCH_SERVICE_PORT ?? "3006", 10),
  elasticsearch: {
    node: process.env.ELASTICSEARCH_NODE ?? "http://localhost:9200",
  },
  redis: {
    url: process.env.REDIS_URL ?? "redis://localhost:6380",
  },
} as const;
