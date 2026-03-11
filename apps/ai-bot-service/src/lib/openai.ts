/**
 * Клиент OnlySq API на базе OpenAI SDK
 *
 * @module lib/openai
 */

import OpenAI from "openai";
import { config } from "../config";

/**
 * Инициализированный клиент OnlySq
 * Мы используем OpenAI SDK, переопределяя baseURL,
 * так как OnlySq API совместим с OpenAI.
 */
export const openai = new OpenAI({
  apiKey: config.onlySqApiKey,
  baseURL: "https://api.onlysq.ru/ai/openai", // Базовый URL OnlySq API
});
