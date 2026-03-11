import { openai } from "./apps/ai-bot-service/src/lib/openai";
import { config } from "./apps/ai-bot-service/src/config";

async function testApi() {
  console.log("Текущий API ключ:", config.onlySqApiKey);

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.1",
      messages: [
        { role: "system", content: "Ты дружелюбный ассистент." },
        { role: "user", content: "Привет! Как дела? Ответь коротко." }
      ],
      max_tokens: 50,
    });

    console.log("✅ Успешный ответ от OnlySq API:");
    console.log(response.choices[0]?.message?.content);
  } catch (err: any) {
    console.error("❌ Ошибка при вызове OnlySq API:");
    console.error(err.message);
    if (err.response) {
      console.error(err.response.data);
    }
  }
}

testApi();
