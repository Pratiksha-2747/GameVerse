import type { NextFunction, Request, Response } from "express";
import { TokenExpiredError } from "jsonwebtoken";
import { prisma } from "../utils/prisma.js";
import { getAccessToken } from "../utils/cookies.js";
import { verifyAccessToken } from "../utils/tokens.js";
import { AppError } from "../utils/AppError.js";

export async function requireAuth(
  request: Request,
  _response: Response,
  next: NextFunction,
): Promise<void> {
  const token = getAccessToken(request);
  if (!token) {
    next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({ where: { id: payload.userId } });

    if (!user || user.status !== "ACTIVE" || user.tokenVersion !== payload.tokenVersion) {
      next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
      return;
    }

    request.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      status: user.status,
      tokenVersion: user.tokenVersion,
      createdAt: user.createdAt,
    };
    next();
  } catch (error) {
    if (error instanceof TokenExpiredError) {
      next(new AppError(401, "TOKEN_EXPIRED", "Access token expired"));
      return;
    }
    next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
  }
}
