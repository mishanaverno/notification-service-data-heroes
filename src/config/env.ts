import dotenv from "dotenv";

dotenv.config();

export interface AppConfig {
  port: number;
  databaseUrl: string;
  logLevel: string;
}

export function loadConfig(): AppConfig {
  const port = Number(process.env.PORT ?? "3000");
  const databaseUrl = process.env.DATABASE_URL;
  const logLevel = process.env.LOG_LEVEL ?? "info";

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  return {
    port,
    databaseUrl,
    logLevel
  };
}
