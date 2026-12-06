import rateLimit from "express-rate-limit";
import type { RequestHandler } from "express";
import { env } from "../config/env.js";

function standardLimiter(max: number, windowMs: number): RequestHandler {
  return rateLimit({
    windowMs,
    max: env.NODE_ENV === "test" ? 10_000 : max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).json({
        success: false,
        error: {
          message: "Too many requests",
          code: "RATE_LIMITED",
        },
      });
    },
  });
}

export const generalApiLimiter = standardLimiter(100, 15 * 60 * 1000);
export const strictAuthLimiter = standardLimiter(10, 15 * 60 * 1000);
