/**
 * AI Bot Service Main Entry
 *
 * Слушает события в Redis (channel_events:*).
 * Если в сообщении есть упоминание бота (например, "@bot" или id бота),
 * генерирует ответ через OnlySq API, сохраняет в ScyllaDB и
 * отправляет обратно в канал через Redis.
 *
 * @module index
 */

import { Elysia } from "elysia";
import { config } from "./config";
import { redisSubscriber, redisPublisher } from "./lib/redis";
import { scyllaClient, connectScylla } from "./lib/scylla";
import { openai } from "./lib/openai";
import { ServerEventType, type IMessage, type ServerToClientEvent } from "@avangard/types";
import cassandra from "cassandra-driver";
import pg from "pg";

/** ID бота (можно вынести в конфиг или БД, здесь захардкожено для примера) */
const BOT_USER_ID = "00000000-0000-4000-8000-000000000000";
const BOT_USERNAME = "Avangard AI";
const BOT_AVATAR = "https://ui-avatars.com/api/?name=AI&background=0D8ABC&color=fff";

/** PostgreSQL пул для получения usernames */
const pgPool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 3,
});

/** Имя Redis-канала для подписки (паттерн) */
const CHANNEL_EVENTS_PATTERN = "channel_events:*";

/**
 * CQL: вставка с now() для timeuuid (как в messages-service).
 * toTimestamp(now()) для created_at.
 */
const INSERT_BOT_MESSAGE_CQL = `
  INSERT INTO messages (channel_id, id, user_id, content, created_at)
  VALUES (?, now(), ?, ?, toTimestamp(now()))
`;

/** CQL: получение последнего сообщения для получения id и created_at */
const SELECT_LATEST_MESSAGE_CQL = `
  SELECT id, channel_id, user_id, content, created_at
  FROM messages
  WHERE channel_id = ?
  LIMIT 1
`;

/** CQL: получение последних N сообщений канала для контекста */
const SELECT_RECENT_MESSAGES_CQL = `
  SELECT user_id, content
  FROM messages
  WHERE channel_id = ?
  LIMIT ?
`;

/**
 * Batch-резолв userId → username через PostgreSQL.
 * Возвращает Map<userId, username>.
 */
async function resolveUsernames(userIds: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  map.set(BOT_USER_ID, BOT_USERNAME);

  const uniqueIds = [...new Set(userIds)].filter((id) => id !== BOT_USER_ID);
  if (uniqueIds.length === 0) return map;

  try {
    const result = await pgPool.query(
      `SELECT id, username FROM users WHERE id = ANY($1)`,
      [uniqueIds]
    );
    for (const row of result.rows) {
      map.set(row.id, row.username);
    }
  } catch (err) {
    console.error("[AI Bot] Ошибка получения usernames:", err);
  }

  return map;
}

async function handleIncomingMessage(channelId: string, message: IMessage) {
  // Игнорируем сообщения от самого бота
  if (message.userId === BOT_USER_ID) {
    return;
  }

  // Проверяем, есть ли упоминание бота в тексте
  const isMentioned = message.content.toLowerCase().includes("@bot") || 
                      message.content.toLowerCase().includes("@ai") ||
                      message.content.toLowerCase().includes("@avangard") ||
                      message.content.toLowerCase().includes("@avangardai");

  if (!isMentioned) {
    return;
  }

  console.log(`[AI Bot] Запрос от пользователя ${message.userId} в канале ${channelId}: ${message.content}`);

  // Фаза 1: "Бот думает..." (загрузка контекста)
  const thinkingEvent: ServerToClientEvent = {
    type: ServerEventType.BOT_THINKING,
    data: {
      channelId,
      userId: BOT_USER_ID,
    }
  };
  await redisPublisher.publish(`channel_events:${channelId}`, JSON.stringify(thinkingEvent));

  try {
    // Загружаем последние 48 сообщений канала (+ system + текущее = 50, лимит OnlySq API)
    const historyResult = await scyllaClient.execute(SELECT_RECENT_MESSAGES_CQL, [
      cassandra.types.Uuid.fromString(channelId),
      48,
    ], { prepare: true });

    const rows = historyResult.rows.reverse(); // ScyllaDB DESC → ASC

    // Batch-резолв авторов
    const allUserIds = rows.map((r) => r.user_id.toString());
    allUserIds.push(message.userId);
    const usernameMap = await resolveUsernames(allUserIds);

    // Формируем контекст с именами авторов
    const chatHistory: Array<{ role: "user" | "assistant"; content: string }> = [];

    for (const row of rows) {
      const userId = row.user_id.toString();
      const content = row.content as string;
      if (!content || content.trim().length === 0) continue;

      if (userId === BOT_USER_ID) {
        chatHistory.push({ role: "assistant", content });
      } else {
        const name = usernameMap.get(userId) || "Пользователь";
        chatHistory.push({ role: "user", content: `[${name}]: ${content}` });
      }
    }

    // Фаза 2: "Бот печатает..." (отправляем запрос к AI)
    const typingEvent: ServerToClientEvent = {
      type: ServerEventType.USER_TYPING,
      data: {
        channelId,
        userId: BOT_USER_ID,
      }
    };
    await redisPublisher.publish(`channel_events:${channelId}`, JSON.stringify(typingEvent));

    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      messages: [
        {
          role: "system",
          content: "Ты — встроенный AI-помощник Avangard. Тебя зовут AvangardAI. "
            + "Тебе доступна история чата для контекста. "
            + "Твоя цель: помогать пользователям сервера отвечать на вопросы кратко и по делу. "
            + "Если тебя попросят поработать с чем-то в диалоге/канале/чате — используй историю чата.",
        },
        ...chatHistory,
        { role: "user", content: message.content.replace(/@bot|@ai|@avangard|@avangardai/gi, "").trim() }
      ],
      max_tokens: 1000,
    });

    const replyContent = completion.choices[0]?.message?.content || "Простите, я не смог сгенерировать ответ.";

    // 1. Сохраняем в ScyllaDB (now() генерирует timeuuid)
    await scyllaClient.execute(INSERT_BOT_MESSAGE_CQL, [
      cassandra.types.Uuid.fromString(channelId),
      cassandra.types.Uuid.fromString(BOT_USER_ID),
      replyContent,
    ], { prepare: true });

    // 2. Получаем сохранённое сообщение (с реальным id и created_at)
    const result = await scyllaClient.execute(SELECT_LATEST_MESSAGE_CQL, [
      cassandra.types.Uuid.fromString(channelId),
    ], { prepare: true });

    const row = result.rows[0];
    const botMessage: IMessage = row ? {
      id: row.id.toString(),
      channelId: row.channel_id.toString(),
      userId: row.user_id.toString(),
      content: row.content,
      createdAt: row.created_at.toISOString(),
    } : {
      id: "00000000-0000-0000-0000-000000000000",
      channelId,
      content: replyContent,
      userId: BOT_USER_ID,
      createdAt: new Date().toISOString(),
    };

    // 3. Публикуем в Redis обратно в канал
    const publishEvent: ServerToClientEvent = {
      type: ServerEventType.MESSAGE_CREATE,
      data: botMessage,
    };
    
    await redisPublisher.publish(`channel_events:${channelId}`, JSON.stringify(publishEvent));
    console.log(`[AI Bot] Ответ отправлен в канал ${channelId}`);

  } catch (error) {
    console.error(`[AI Bot] Ошибка при обработке сообщения:`, error);
    // Отправляем сообщение об ошибке в чат (через Redis, без ScyllaDB)
    const errorEvent: ServerToClientEvent = {
      type: ServerEventType.MESSAGE_CREATE,
      data: {
        id: "00000000-0000-0000-0000-000000000001",
        channelId,
        content: "Возникла ошибка при обращении к AI сервису. Попробуйте позже.",
        userId: BOT_USER_ID,
        createdAt: new Date().toISOString(),
      },
    };
    await redisPublisher.publish(`channel_events:${channelId}`, JSON.stringify(errorEvent));
  }
}

async function start() {
  await connectScylla();

  // Подписка по паттерну на все каналы
  redisSubscriber.psubscribe(CHANNEL_EVENTS_PATTERN, (err, count) => {
    if (err) {
      console.error("Redis psubscribe error:", err);
    } else {
      console.log(`[AI Bot] Подписан на ${count} паттерн(ов) (паттерн: ${CHANNEL_EVENTS_PATTERN})`);
    }
  });

  redisSubscriber.on("pmessage", async (pattern, channel, message) => {
    if (pattern !== CHANNEL_EVENTS_PATTERN) return;

    try {
      const payload = JSON.parse(message) as ServerToClientEvent;
      
      // Нас интересуют только новые сообщения
      if (payload.type === ServerEventType.MESSAGE_CREATE) {
        const msg = payload.data as IMessage;
        const channelId = channel.replace("channel_events:", "");
        
        await handleIncomingMessage(channelId, msg);
      }
    } catch (error) {
      console.error("[AI Bot] Ошибка парсинга события:", error);
    }
  });

  const app = new Elysia()
    .get("/health", () => ({ status: "ok", service: "ai-bot-service" }))
    .listen(config.port);

  console.log(`🦊 AI Bot Service running at ${app.server?.hostname}:${app.server?.port}`);
}

start().catch(console.error);
