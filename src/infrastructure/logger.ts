import pino from "pino";
import { Logger } from "../application/contracts";

export function createLogger(level: string): Logger {
  return pino({
    level
  });
}
