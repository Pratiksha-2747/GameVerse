import { Router } from "express";
import { prisma } from "../utils/prisma.js";

export const healthRouter = Router();

healthRouter.get("/health", async (_request, response) => {
  let database: "connected" | "disconnected" = "connected";

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = "disconnected";
  }

  response.json({
    success: true,
    status: "ok",
    uptime: process.uptime(),
    database,
  });
});
