import { describe, it, expect, spyOn } from "bun:test";

// Устанавливаем фейковые переменные окружения
process.env.MINIO_ENDPOINT = "localhost";
process.env.MINIO_PORT = "9000";
process.env.MINIO_ACCESS_KEY = "dummy-key";
process.env.MINIO_SECRET_KEY = "dummy-secret";
process.env.MINIO_PUBLIC_URL = "http://localhost:9000";
process.env.NODE_ENV = "test"; // Включаем встроенный мок

import { Elysia } from "elysia";
import { uploadRoutes } from "../src/routes/upload.routes";
import { s3Client } from "../src/lib/s3";

// Мокаем отправку команды в S3 в рантайме
spyOn(s3Client, "send").mockResolvedValue({} as never);

describe("Storage Service Routes", () => {
  const app = new Elysia().use(uploadRoutes);

  describe("POST /upload/avatar", () => {
    it("should reject files with invalid mime types", async () => {
      // Создаем текстовый файл (не картинку)
      const file = new File(["not an image"], "test.txt", { type: "text/plain" });
      const formData = new FormData();
      formData.append("file", file);

      const response = await app.handle(
        new Request("http://localhost/upload/avatar", {
          method: "POST",
          body: formData,
        })
      );

      expect(response.status).toBe(400); // FileValidationError
      const body = await response.json();
      expect(body.success).toBe(false);
      expect(body.message).toInclude("Разрешены только форматы JPEG, PNG, WEBP и SVG");
    });

    it("should accept valid images and return URL", async () => {
      // Создаем фейковую картинку
      const file = new File(["fake image content"], "avatar.png", { type: "image/png" });
      const formData = new FormData();
      formData.append("file", file);

      const response = await app.handle(
        new Request("http://localhost/upload/avatar", {
          method: "POST",
          body: formData,
        })
      );

      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body.success).toBe(true);
      expect(body.data.url).toMatch(/http:\/\/localhost:9000\/avatars\/.*\.png/);
    });
  });

  describe("POST /upload/attachment", () => {
    it("should accept documents", async () => {
      // Создаем фейковый PDF
      const file = new File(["fake pdf content"], "doc.pdf", { type: "application/pdf" });
      const formData = new FormData();
      formData.append("file", file);

      const response = await app.handle(
        new Request("http://localhost/upload/attachment", {
          method: "POST",
          body: formData,
        })
      );

      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body.success).toBe(true);
      expect(body.data.mimetype).toBe("application/pdf");
      expect(body.data.url).toInclude("/attachments/");
    });
  });
});
