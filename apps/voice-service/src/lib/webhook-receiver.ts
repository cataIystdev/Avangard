/**
 * Фабрика WebhookReceiver для LiveKit
 *
 * Создаёт и экспортирует экземпляр WebhookReceiver,
 * который валидирует подписи вебхуков от LiveKit Server.
 *
 * Вынесен в отдельный модуль для возможности подмены в тестах.
 *
 * @module lib/webhook-receiver
 */

import { WebhookReceiver } from "livekit-server-sdk";
import { config } from "../config";

/**
 * Экземпляр приёмника вебхуков LiveKit.
 *
 * Проверяет подпись заголовка Authorization с использованием
 * API-ключа и секрета LiveKit.
 */
export const webhookReceiver = new WebhookReceiver(
  config.livekitApiKey,
  config.livekitApiSecret
);
