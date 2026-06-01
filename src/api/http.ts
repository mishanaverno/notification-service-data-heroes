import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import swaggerUi from "swagger-ui-express";
import { NotificationEvaluationService } from "../application/evaluation-service";
import { PreferencesService } from "../application/contracts";
import { Logger } from "../application/contracts";
import { buildOpenApiDocument } from "./openapi";
import {
  evaluationSchema,
  updatePreferencesSchema
} from "../shared/validation";

interface BuildAppDeps {
  logger: Logger;
  preferencesService: PreferencesService;
  evaluationService: NotificationEvaluationService;
  readinessCheck: () => Promise<boolean>;
}

export function buildApp({
  logger,
  preferencesService,
  evaluationService,
  readinessCheck
}: BuildAppDeps) {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.use(pinoHttp({ logger: logger as never }));
  app.use("/docs", swaggerUi.serve);
  app.get("/docs", (request, response, next) => {
    try {
      const openApiDocument = buildOpenApiDocument(
        `${request.protocol}://${request.get("host")}`
      );

      const swaggerHtml = swaggerUi.generateHTML(openApiDocument, {
        swaggerOptions: {
          persistAuthorization: true
        }
      });

      response.send(swaggerHtml);
    } catch (error) {
      next(error);
    }
  });

  app.get("/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.get("/ready", async (_request, response, next) => {
    try {
      const ready = await readinessCheck();

      if (!ready) {
        response.status(503).json({ status: "not_ready" });
        return;
      }

      response.json({ status: "ready" });
    } catch (error) {
      next(error);
    }
  });

  app.get("/openapi.json", (_request, response) => {
    response.json(
      buildOpenApiDocument(
        `${_request.protocol}://${_request.get("host")}`
      )
    );
  });

  app.get("/users/:id/preferences", async (request, response, next) => {
    try {
      const result = await preferencesService.getUserPreferences(
        request.params.id
      );
      response.json(result);
    } catch (error) {
      next(error);
    }
  });

  app.post("/users/:id/preferences", async (request, response, next) => {
    try {
      const payload = updatePreferencesSchema.parse(request.body);
      const result = await preferencesService.updateUserPreferences({
        userId: request.params.id,
        preferences: payload.preferences,
        quietHours: payload.quietHours
      });
      response.json(result);
    } catch (error) {
      next(error);
    }
  });

  app.post("/evaluate", async (request, response, next) => {
    try {
      const payload = evaluationSchema.parse(request.body);
      const result = await evaluationService.evaluate(payload);
      response.json(result);
    } catch (error) {
      next(error);
    }
  });

  app.use(
    (
      error: Error & { statusCode?: number; issues?: unknown },
      _request: Request,
      response: Response,
      _next: NextFunction
    ) => {
      if ("issues" in error) {
        response.status(400).json({
          message: "Validation failed",
          details: error.issues
        });
        return;
      }

      logger.error({ err: error }, "Request failed");
      response.status(error.statusCode ?? 500).json({
        message: error.message ?? "Internal server error"
      });
    }
  );

  return app;
}
