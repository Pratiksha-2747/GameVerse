import jwt from "jsonwebtoken";
import express from "express";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ErrorRequestHandler } from "express";
import { app } from "../src/app.js";
import { env } from "../src/config/env.js";
import { requireRole } from "../src/middlewares/requireRole.js";
import {
  emailSchema,
  passwordSchema,
  registerSchema,
  usernameSchema,
} from "../src/validators/auth.validator.js";
import { prisma } from "../src/utils/prisma.js";
import { accessCookieName, refreshCookieName } from "../src/utils/cookies.js";
import { signAccessToken } from "../src/utils/tokens.js";
import { signRefreshToken } from "../src/utils/tokens.js";
import { AppError } from "../src/utils/AppError.js";

const createdUser = {
  id: "user-123",
  username: "PlayerOne",
  usernameLower: "playerone",
  email: "player@example.com",
  passwordHash: "not-returned",
  role: "PLAYER" as const,
  status: "ACTIVE" as const,
  tokenVersion: 0,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

function getSetCookies(response: { headers: { "set-cookie"?: string | string[] } }): string {
  const cookies = response.headers["set-cookie"];
  return Array.isArray(cookies) ? cookies.join(";") : (cookies ?? "");
}

function createRoleApp(role: "PLAYER" | "ADMIN") {
  const roleApp = express();
  roleApp.use((request, _response, next) => {
    request.user = {
      id: createdUser.id,
      username: createdUser.username,
      email: createdUser.email,
      role,
      status: createdUser.status,
      tokenVersion: createdUser.tokenVersion,
      createdAt: createdUser.createdAt,
    };
    next();
  });
  roleApp.get("/", requireRole("ADMIN"), (_request, response) => {
    response.json({ success: true });
  });
  const roleErrorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
    if (error instanceof AppError) {
      response.status(error.statusCode).json({
        success: false,
        error: { code: error.code, message: error.message },
      });
      return;
    }
    response.status(500).end();
  };
  roleApp.use(roleErrorHandler);
  return roleApp;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("auth validation", () => {
  it("accepts and cleans valid register and login values", () => {
    expect(usernameSchema.parse("  Player_One  ")).toBe("Player_One");
    expect(emailSchema.parse("  Player@Example.COM  ")).toBe("player@example.com");
    expect(passwordSchema.parse("StrongPass1")).toBe("StrongPass1");
    expect(
      registerSchema.safeParse({
        username: "Player_One",
        email: "Player@Example.COM",
        password: "StrongPass1",
        confirmPassword: "StrongPass1",
      }).success,
    ).toBe(true);
  });

  it("rejects invalid usernames, emails, passwords, and mismatched confirmation", () => {
    expect(usernameSchema.safeParse("1Player").success).toBe(false);
    expect(usernameSchema.safeParse("ab").success).toBe(false);
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
    expect(passwordSchema.safeParse("password").success).toBe(false);
    expect(passwordSchema.safeParse("Password1 ").success).toBe(false);
    expect(passwordSchema.safeParse("Password1").success).toBe(false);

    const mismatch = registerSchema.safeParse({
      username: "PlayerOne",
      email: "player@example.com",
      password: "StrongPass1",
      confirmPassword: "StrongPass2",
    });
    expect(mismatch.success).toBe(false);
  });

  it("returns field details for invalid register bodies", async () => {
    const response = await request(app).post("/api/auth/register").send({
      username: "1bad",
      email: "bad",
      password: "weak",
      confirmPassword: "different",
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual(expect.any(Array));
  });
});

describe("register", () => {
  it("creates a user and sets auth cookies", async () => {
    vi.spyOn(prisma.user, "findUnique").mockResolvedValue(null);
    vi.spyOn(prisma.user, "create").mockResolvedValue(createdUser);

    const response = await request(app).post("/api/auth/register").send({
      username: "PlayerOne",
      email: "Player@Example.com",
      password: "StrongPass1",
      confirmPassword: "StrongPass1",
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toMatchObject({
      id: "user-123",
      username: "PlayerOne",
      email: "player@example.com",
      role: "PLAYER",
    });
    expect(JSON.stringify(response.body)).not.toContain("passwordHash");
    expect(getSetCookies(response)).toContain(accessCookieName);
    expect(getSetCookies(response)).toContain(refreshCookieName);
  });

  it("returns 409 for a duplicate username", async () => {
    vi.spyOn(prisma.user, "findUnique").mockResolvedValue(createdUser);

    const response = await request(app).post("/api/auth/register").send({
      username: "PlayerOne",
      email: "player@example.com",
      password: "StrongPass1",
      confirmPassword: "StrongPass1",
    });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("USERNAME_TAKEN");
  });

  it("returns 409 for a duplicate email", async () => {
    vi.spyOn(prisma.user, "findUnique")
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(createdUser);

    const response = await request(app).post("/api/auth/register").send({
      username: "PlayerTwo",
      email: "player@example.com",
      password: "StrongPass1",
      confirmPassword: "StrongPass1",
    });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("EMAIL_TAKEN");
  });
});

describe("login and me", () => {
  it("logs in successfully", async () => {
    const bcrypt = await import("bcryptjs");
    vi.spyOn(prisma.user, "findFirst").mockResolvedValue({
      ...createdUser,
      passwordHash: await bcrypt.hash("StrongPass1", 4),
    });

    const response = await request(app).post("/api/auth/login").send({
      identifier: "PlayerOne",
      password: "StrongPass1",
    });

    expect(response.status).toBe(200);
    expect(response.body.data.username).toBe("PlayerOne");
    expect(getSetCookies(response)).toContain(accessCookieName);
  });

  it("rejects a wrong password with the generic credentials message", async () => {
    const bcrypt = await import("bcryptjs");
    vi.spyOn(prisma.user, "findFirst").mockResolvedValue({
      ...createdUser,
      passwordHash: await bcrypt.hash("StrongPass1", 4),
    });

    const response = await request(app).post("/api/auth/login").send({
      identifier: "PlayerOne",
      password: "WrongPass1",
    });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe("Invalid credentials");
  });

  it("uses the generic credentials message for unknown users", async () => {
    vi.spyOn(prisma.user, "findFirst").mockResolvedValue(null);

    const response = await request(app).post("/api/auth/login").send({
      identifier: "MissingUser",
      password: "StrongPass1",
    });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe("Invalid credentials");
  });

  it("rejects suspended accounts", async () => {
    const bcrypt = await import("bcryptjs");
    vi.spyOn(prisma.user, "findFirst").mockResolvedValue({
      ...createdUser,
      status: "SUSPENDED",
      passwordHash: await bcrypt.hash("StrongPass1", 4),
    });

    const response = await request(app).post("/api/auth/login").send({
      identifier: "PlayerOne",
      password: "StrongPass1",
    });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("ACCOUNT_SUSPENDED");
  });

  it("returns the current user with a valid cookie", async () => {
    vi.spyOn(prisma.user, "findUnique").mockResolvedValue(createdUser);
    const access = signAccessToken(createdUser.id, createdUser.tokenVersion);

    const response = await request(app)
      .get("/api/auth/me")
      .set("Cookie", `${accessCookieName}=${access}`);

    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(createdUser.id);
  });

  it("rejects me without a cookie", async () => {
    const response = await request(app).get("/api/auth/me");
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("distinguishes an expired access token", async () => {
    const expired = jwt.sign({ userId: createdUser.id, tokenVersion: 0 }, env.JWT_ACCESS_SECRET, {
      expiresIn: -1,
    });
    const response = await request(app)
      .get("/api/auth/me")
      .set("Cookie", `${accessCookieName}=${expired}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("TOKEN_EXPIRED");
  });

  it("rejects a tampered access token", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Cookie", `${accessCookieName}=tampered-token`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });
});

describe("refresh", () => {
  it("rotates auth cookies with a valid refresh cookie", async () => {
    vi.spyOn(prisma.user, "findUnique").mockResolvedValue(createdUser);
    const refresh = signRefreshToken(createdUser.id, createdUser.tokenVersion);

    const response = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", `${refreshCookieName}=${refresh}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(getSetCookies(response)).toContain(accessCookieName);
    expect(getSetCookies(response)).toContain(refreshCookieName);
  });

  it("clears cookies when the refresh cookie is invalid", async () => {
    const response = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", `${refreshCookieName}=tampered-token`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
    expect(getSetCookies(response)).toContain(refreshCookieName);
  });
});

describe("logout and role middleware", () => {
  it("clears both auth cookies", async () => {
    const response = await request(app).post("/api/auth/logout");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    const cookies = getSetCookies(response);
    expect(cookies).toContain(accessCookieName);
    expect(cookies).toContain(refreshCookieName);
  });

  it("allows an allowed role and blocks a forbidden role", async () => {
    const allowed = await request(createRoleApp("ADMIN")).get("/");
    expect(allowed.status).toBe(200);
    expect(allowed.body.success).toBe(true);

    const blocked = await request(createRoleApp("PLAYER")).get("/");
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe("FORBIDDEN");
  });
});
