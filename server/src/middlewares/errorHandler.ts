import type { ErrorRequestHandler } from "express";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

export const errorHandler: ErrorRequestHandler = (error, request, response, _next) => {
  const isExpectedError = error instanceof AppError;
  const statusCode = isExpectedError ? error.statusCode : 500;
  const code = isExpectedError ? error.code : "INTERNAL_SERVER_ERROR";
  const message =
    isExpectedError && (statusCode < 500 || env.NODE_ENV !== "production")
      ? error.message
      : "Internal server error";

  request.log.error({ code, statusCode }, message);
  response.status(statusCode).json({
    success: false,
    error: {
      message,
      code,
    },
  });
};
