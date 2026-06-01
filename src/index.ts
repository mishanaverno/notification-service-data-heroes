import { buildApp } from "./api/http";
import { NotificationEvaluationService } from "./application/evaluation-service";
import { NotificationGlobalPoliciesService } from "./application/global-policies-service";
import { NotificationPreferencesService } from "./application/preferences-service";
import { loadConfig } from "./config/env";
import { runMigrations } from "./infrastructure/db/migrate";
import { createPool } from "./infrastructure/db/pool";
import { createLogger } from "./infrastructure/logger";
import { PostgresGlobalPoliciesRepository } from "./infrastructure/repositories/postgres-global-policies-repository";
import { PostgresPreferencesRepository } from "./infrastructure/repositories/postgres-preferences-repository";

async function bootstrap() {
  const config = loadConfig();
  const logger = createLogger(config.logLevel);
  const pool = createPool(config.databaseUrl);

  await runMigrations(pool);

  const preferencesRepository = new PostgresPreferencesRepository(pool);
  const policiesRepository = new PostgresGlobalPoliciesRepository(pool);
  const preferencesService = new NotificationPreferencesService(
    preferencesRepository,
    logger
  );
  const globalPoliciesService = new NotificationGlobalPoliciesService(
    policiesRepository,
    logger
  );
  const evaluationService = new NotificationEvaluationService(
    preferencesService,
    policiesRepository,
    logger
  );

  const app = buildApp({
    logger,
    preferencesService,
    globalPoliciesService,
    evaluationService,
    readinessCheck: async () => {
      await pool.query("SELECT 1");
      return true;
    }
  });

  const server = app.listen(config.port, () => {
    logger.info({ port: config.port }, "Notification preferences service started");
  });

  const shutdown = async () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
