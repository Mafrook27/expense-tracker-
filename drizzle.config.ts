import { defineConfig } from "drizzle-kit";

const url = (
  process.env.TURSO_DATABASE_URL ||
  process.env.DATABASE_URL ||
  "file:./data/outlay.db"
).trim();

const authToken =
  (
    process.env.TURSO_AUTH_TOKEN ||
    process.env.DATABASE_AUTH_TOKEN ||
    ""
  ).trim() || undefined;

const isTurso = url.startsWith("libsql:") || url.startsWith("https:");

export default defineConfig(
  isTurso
    ? {
        schema: "./src/shared/db/schema.ts",
        out: "./drizzle",
        dialect: "turso",
        dbCredentials: {
          url,
          authToken,
        },
      }
    : {
        schema: "./src/shared/db/schema.ts",
        out: "./drizzle",
        dialect: "sqlite",
        dbCredentials: {
          url,
        },
      }
);
