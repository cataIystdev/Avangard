/**
 * Конфигурация сервиса Storage
 *
 * @module config
 */

export const config = {
  port: parseInt(process.env.STORAGE_SERVICE_PORT ?? "3005", 10),
  s3: {
    endpoint: `http://${process.env.MINIO_ENDPOINT ?? "localhost"}:${
      process.env.MINIO_PORT ?? "9000"
    }`,
    accessKeyId: process.env.MINIO_ROOT_USER ?? "avangard_minio_admin",
    secretAccessKey:
      process.env.MINIO_ROOT_PASSWORD ?? "avangard_minio_password",
    forcePathStyle: true,
    region: "us-east-1", // MinIO default region
    publicUrl: process.env.MINIO_PUBLIC_URL ?? "http://localhost:9000",
  },
} as const;
