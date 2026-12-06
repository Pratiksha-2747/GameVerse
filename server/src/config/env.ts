import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  CLIENT_ORIGIN: z.string().url().default("http://localhost:5173"),
  JWT_ACCESS_SECRET: z.string().min(1),
  JWT_REFRESH_SECRET: z.string().min(1),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
  TRUST_PROXY: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const details = parsedEnv.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  console.error(`Invalid environment configuration: ${details}`);
  process.exit(1);
}

if (parsedEnv.data.NODE_ENV === "production") {
  if (parsedEnv.data.JWT_ACCESS_SECRET.length < 32) {
    console.error(
      "Invalid environment configuration: JWT_ACCESS_SECRET must be at least 32 characters in production",
    );
    process.exit(1);
  }
  if (parsedEnv.data.JWT_REFRESH_SECRET.length < 32) {
    console.error(
      "Invalid environment configuration: JWT_REFRESH_SECRET must be at least 32 characters in production",
    );
    process.exit(1);
  }
}

export const env = parsedEnv.data;
