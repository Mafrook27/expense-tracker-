import { defineConfig } from "drizzle-kit";

function cleanEnv(value: string | undefined): string {
  const trimmed = (value ?? "").trim();
  if (!trimmed || trimmed === "[SENSITIVE]") return "";
  return trimmed;
}

function isValidDbUrl(value: string): boolean {
  return /^(file:|libsql:|https?:|wss?:)/i.test(value);
}

const tursoUrl = cleanEnv(process.env.TURSO_DATABASE_URL);
const envDbUrl = cleanEnv(process.env.DATABASE_URL);
const url = isValidDbUrl(tursoUrl)
  ? tursoUrl
  : isValidDbUrl(envDbUrl)
    ? envDbUrl
    : "file:./data/outlay.db";

const authToken =
  cleanEnv(process.env.TURSO_AUTH_TOKEN) ||
  cleanEnv(process.env.DATABASE_AUTH_TOKEN) ||
  undefined;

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
