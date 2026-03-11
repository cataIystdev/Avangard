/**
 * Настройка клиента S3 (MinIO)
 *
 * Инициализация клиента AWS SDK v3 для работы с MinIO.
 * Включает функции для создания бакетов и установки публичных политик.
 *
 * @module lib/s3
 */

import {
  S3Client,
  CreateBucketCommand,
  PutBucketPolicyCommand,
  HeadBucketCommand,
} from "@aws-sdk/client-s3";
import { config } from "../config";

/**
 * Экземпляр клиента S3.
 * Настроен для работы с MinIO (forcePathStyle: true).
 */
export const s3Client = new S3Client({
  endpoint: config.s3.endpoint,
  region: config.s3.region,
  credentials: {
    accessKeyId: config.s3.accessKeyId,
    secretAccessKey: config.s3.secretAccessKey,
  },
  forcePathStyle: config.s3.forcePathStyle,
});

/**
 * Список необходимых бакетов.
 */
export const BUCKETS = {
  AVATARS: "avatars",
  ATTACHMENTS: "attachments",
} as const;

/**
 * Инициализирует бакеты в MinIO при старте сервиса.
 *
 * Проверяет наличие бакетов 'avatars' и 'attachments'.
 * Если их нет — создаёт и устанавливает политику PublicRead,
 * чтобы фронтенд мог получать файлы по прямым ссылкам без пре-сайн урлов.
 */
export async function initBuckets(): Promise<void> {
  console.log("📦 Инициализация бакетов MinIO...");

  for (const bucket of Object.values(BUCKETS)) {
    try {
      /** Проверка существования бакета */
      await s3Client.send(new HeadBucketCommand({ Bucket: bucket }));
      console.log(`✅ Бакет '${bucket}' уже существует.`);
    } catch (error: any) {
      /** Ошибка 404 означает, что бакета нет, создаём его */
      if (error.name === "NotFound" || error.$metadata?.httpStatusCode === 404) {
        console.log(`🔨 Создание бакета '${bucket}'...`);
        await s3Client.send(new CreateBucketCommand({ Bucket: bucket }));

        /** Установка публичной политики на чтение */
        console.log(`🔐 Установка политики PublicRead для '${bucket}'...`);
        const policy = {
          Version: "2012-10-17",
          Statement: [
            {
              Sid: "PublicReadGetObject",
              Effect: "Allow",
              Principal: "*",
              Action: ["s3:GetObject"],
              Resource: [`arn:aws:s3:::${bucket}/*`],
            },
          ],
        };

        await s3Client.send(
          new PutBucketPolicyCommand({
            Bucket: bucket,
            Policy: JSON.stringify(policy),
          })
        );
        console.log(`✅ Бакет '${bucket}' успешно создан и настроен.`);
      } else {
        console.error(`❌ Ошибка проверки бакета '${bucket}':`, error);
        throw error;
      }
    }
  }
}
