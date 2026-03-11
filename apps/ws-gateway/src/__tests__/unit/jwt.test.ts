/**
 * Unit-тесты для JWT валидации WS Gateway
 *
 * Проверяют корректность валидации JWT-токенов при подключении
 * к WebSocket-серверу.
 *
 * @module tests/jwt
 */

import { describe, it, expect } from "bun:test";
import { SignJWT } from "jose";
import { validateToken } from "../../lib/jwt";

/**
 * Генерирует тестовый JWT-токен.
 */
async function generateTestToken(
  payload: Record<string, unknown>,
  secret: string,
  options?: {
    issuer?: string;
    expiresIn?: string;
  }
): Promise<string> {
  const secretKey = new TextEncoder().encode(secret);

  let builder = new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt();

  if (options?.issuer) {
    builder = builder.setIssuer(options.issuer);
  }

  if (options?.expiresIn) {
    builder = builder.setExpirationTime(options.expiresIn);
  } else {
    builder = builder.setExpirationTime("1h");
  }

  return builder.sign(secretKey);
}

describe("JWT валидация WS Gateway", () => {
  const jwtSecret = process.env.JWT_SECRET ?? "test-secret";

  it("должен валидировать корректный токен", async () => {
    const token = await generateTestToken(
      { userId: "test-user-123", username: "testuser" },
      jwtSecret,
      { issuer: "avangard-auth" }
    );

    const result = await validateToken(token);

    expect(result.valid).toBe(true);
    expect(result.userId).toBe("test-user-123");
    expect(result.username).toBe("testuser");
  });

  it("должен отклонить токен с неверной подписью", async () => {
    const token = await generateTestToken(
      { userId: "test-user-123" },
      "wrong-secret",
      { issuer: "avangard-auth" }
    );

    const result = await validateToken(token);

    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
  });

  it("должен отклонять невалидную строку", async () => {
    const result = await validateToken("not-a-valid-jwt");

    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
  });
});
