import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { apiRouter } from "./routes/index.js";
import { AppError } from "./utils/AppError.js";
import { generalApiLimiter } from "./middlewares/rateLimiters.js";

export const app = express();

if (env.TRUST_PROXY) {
  app.set("trust proxy", 1);
} else {
  app.set("trust proxy", false);
}

app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use(
  pinoHttp({
    redact: [
      "req.headers",
      "req.headers.authorization",
      "req.headers.cookie",
      "req.body.password",
      "req.body.confirmPassword",
      "req.body.passwordHash",
      "password",
      "passwordHash",
      "confirmPassword",
      "accessToken",
      "refreshToken",
      "token",
    ],
  }),
);
app.use("/api", generalApiLimiter);
app.use("/api", apiRouter);
app.use((_request, _response, next) => {
  next(new AppError(404, "NOT_FOUND", "Route not found"));
});
app.use(errorHandler);
