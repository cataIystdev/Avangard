/**
 * Клиент Elasticsearch (Search Service)
 *
 * Отвечает за:
 * - Инициализацию клиента @elastic/elasticsearch
 * - Создание индекса `messages` с правильным маппингом
 * - Индексацию новых сообщений
 * - Полнотекстовый поиск с хайлайтами
 *
 * @module lib/elasticsearch
 */

import { Client } from "@elastic/elasticsearch";
import { HttpConnection } from "@elastic/transport";
import { config } from "../config";
import type { IMessage, SearchMessageHit } from "@avangard/types";

/**
 * Используем HttpConnection вместо дефолтного UndiciConnection,
 * так как Undici несовместим с Bun runtime.
 */
export const esClient = new Client({
  node: config.elasticsearch.node,
  Connection: HttpConnection,
});

const INDEX_NAME = "messages";

/**
 * Инициализация индекса `messages` при старте сервиса.
 */
export async function initElasticsearch(): Promise<void> {
  console.log("🔍 Проверка индекса Elasticsearch...");
  
  try {
    const exists = await esClient.indices.exists({ index: INDEX_NAME });
    
    if (!exists) {
      console.log(`🔨 Создание индекса '${INDEX_NAME}'...`);
      await esClient.indices.create({
        index: INDEX_NAME,
        body: {
          mappings: {
            properties: {
              id: { type: "keyword" },
              channel_id: { type: "keyword" },
              user_id: { type: "keyword" },
              content: { type: "text" },
              attachment_url: { type: "keyword" },
              created_at: { type: "date" },
            },
          },
        },
      });
      console.log(`✅ Индекс '${INDEX_NAME}' успешно создан.`);
    } else {
      console.log(`✅ Индекс '${INDEX_NAME}' уже существует.`);
    }
  } catch (error) {
    console.error("❌ Ошибка инициализации Elasticsearch:", error);
    throw error;
  }
}

/**
 * Индексация нового сообщения.
 * 
 * @param message Сообщение для индексации
 */
export async function indexMessage(message: IMessage): Promise<void> {
  try {
    await esClient.index({
      index: INDEX_NAME,
      id: message.id, // Использование ID сообщения как ID документа
      document: {
        id: message.id,
        channel_id: message.channelId,
        user_id: message.userId,
        content: message.content,
        attachment_url: message.attachmentUrl ?? null,
        created_at: message.createdAt,
      },
    });
  } catch (error) {
    console.error(`❌ Ошибка индексации сообщения ${message.id}:`, error);
  }
}

/**
 * Полнотекстовый поиск сообщений в канале.
 * 
 * @param channelId ID канала
 * @param query Поисковый запрос
 * @param limit Максимальное количество результатов
 * @returns Массив найденных сообщений с хайлайтами и общее количество
 */
export async function searchMessages(
  channelId: string,
  query: string,
  limit: number = 20
): Promise<{ hits: SearchMessageHit[]; total: number }> {
  try {
    const result = await esClient.search({
      index: INDEX_NAME,
      size: limit,
      body: {
        query: {
          bool: {
            must: [
              { match: { content: query } }
            ],
            filter: [
              { term: { channel_id: channelId } }
            ]
          }
        },
        highlight: {
          fields: {
            content: {
              pre_tags: ["<em>"],
              post_tags: ["</em>"],
            }
          }
        },
        sort: [
          { _score: { order: "desc" } },
          { created_at: { order: "desc" } }
        ]
      }
    });

    const total = typeof result.hits.total === 'number' 
      ? result.hits.total 
      : result.hits.total?.value ?? 0;

    const hits: SearchMessageHit[] = result.hits.hits.map((hit: any) => ({
      id: hit._source.id,
      channelId: hit._source.channel_id,
      userId: hit._source.user_id,
      content: hit._source.content,
      attachmentUrl: hit._source.attachment_url ?? null,
      createdAt: hit._source.created_at,
      highlights: hit.highlight?.content || [],
    }));

    return { hits, total };
  } catch (error) {
    console.error("❌ Ошибка поиска в Elasticsearch:", error);
    throw error;
  }
}
