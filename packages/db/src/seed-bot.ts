import { db } from "./connection";
import { users } from "./schema";

const BOT_USER_ID = "00000000-0000-4000-8000-000000000000";
const BOT_USERNAME = "Avangard AI";
const BOT_AVATAR = "https://ui-avatars.com/api/?name=AI&background=0D8ABC&color=fff";
const BOT_EMAIL = "ai@avangard.local";

async function seedBot() {
  try {
    console.log("Seeding AI Bot user...");
    await db
      .insert(users)
      .values({
        id: BOT_USER_ID,
        username: BOT_USERNAME,
        email: BOT_EMAIL,
        passwordHash: "ai-bot-no-password",
        avatarUrl: BOT_AVATAR,
      })
      .onConflictDoNothing();

    console.log("AI Bot user seeded successfully.");
  } catch (error) {
    console.error("Error seeding AI Bot:", error);
  } finally {
    process.exit(0);
  }
}

seedBot();
