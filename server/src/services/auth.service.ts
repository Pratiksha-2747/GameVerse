import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { env } from "../config/env.js";
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/tokens.js";
import type { Response } from "express";
import {
  accessCookieName,
  refreshCookieName,
  getAccessCookieOptions,
  getRefreshCookieOptions,
} from "../utils/cookies.js";

const dummyPasswordHash = "$2b$12$ANtMDDJVZJCwgl/EdEgphuFFXEVa//A2MLYZXZxRMNZtox3uxhnWq";

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  role: "PLAYER" | "ADMIN";
  createdAt: Date;
}

export function serializeUser(user: {
  id: string;
  username: string;
  email: string;
  role: "PLAYER" | "ADMIN";
  createdAt: Date;
}): AuthUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function setAuthCookies(response: Response, userId: string, tokenVersion: number): void {
  response.cookie(
    accessCookieName,
    signAccessToken(userId, tokenVersion),
    getAccessCookieOptions(),
  );
  response.cookie(
    refreshCookieName,
    signRefreshToken(userId, tokenVersion),
    getRefreshCookieOptions(),
  );
}

export async function register(body: { username: string; email: string; password: string }) {
  const usernameLower = body.username.toLowerCase();
  const existingUsername = await prisma.user.findUnique({ where: { usernameLower } });
  if (existingUsername) {
    throw new AppError(409, "USERNAME_TAKEN", "Username is already taken");
  }

  const existingEmail = await prisma.user.findUnique({ where: { email: body.email } });
  if (existingEmail) {
    throw new AppError(409, "EMAIL_TAKEN", "Email is already taken");
  }

  const passwordHash = await bcrypt.hash(body.password, env.BCRYPT_ROUNDS);

  try {
    const user = await prisma.user.create({
      data: {
        username: body.username,
        usernameLower,
        email: body.email,
        passwordHash,
      },
    });
    return user;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const targets = Array.isArray(error.meta?.target) ? error.meta.target : [];
      const joinedTargets = targets.join(",");
      if (joinedTargets.includes("usernameLower")) {
        throw new AppError(409, "USERNAME_TAKEN", "Username is already taken");
      }
      if (joinedTargets.includes("email")) {
        throw new AppError(409, "EMAIL_TAKEN", "Email is already taken");
      }
      throw new AppError(409, "USERNAME_OR_EMAIL_TAKEN", "Username or email is already taken");
    }
    throw error;
  }
}

export async function login(identifier: string, password: string) {
  const normalized = identifier.toLowerCase();
  const user = await prisma.user.findFirst({
    where: normalized.includes("@") ? { email: normalized } : { usernameLower: normalized },
  });

  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? dummyPasswordHash);
  if (!user || !passwordMatches) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid credentials");
  }
  if (user.status === "SUSPENDED") {
    throw new AppError(403, "ACCOUNT_SUSPENDED", "Account is suspended");
  }
  return user;
}

export async function refresh(refreshToken: string) {
  const payload = verifyRefreshToken(refreshToken);
  const user = await prisma.user.findUnique({ where: { id: payload.userId } });

  if (!user || user.status !== "ACTIVE" || user.tokenVersion !== payload.tokenVersion) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid refresh token");
  }
  return user;
}
