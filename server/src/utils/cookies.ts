import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env.js";

export const accessCookieName = "gameverse_access";
export const refreshCookieName = "gameverse_refresh";

function durationToMilliseconds(duration: string): number {
  const match = /^(\d+)(ms|s|m|h|d)$/.exec(duration.trim());
  if (!match) {
    return 15 * 60 * 1000;
  }

  const value = Number(match[1]);
  const unit = match[2];
  const multipliers: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * multipliers[unit];
}

export function getAccessCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: durationToMilliseconds(env.JWT_ACCESS_EXPIRES_IN),
  };
}

export function getRefreshCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/api/auth",
    maxAge: durationToMilliseconds(env.JWT_REFRESH_EXPIRES_IN),
  };
}

export function clearAuthCookies(response: Response): void {
  response.clearCookie(accessCookieName, getAccessCookieOptions());
  response.clearCookie(refreshCookieName, getRefreshCookieOptions());
}

export function getAccessToken(request: Request): string | undefined {
  return request.cookies?.[accessCookieName] as string | undefined;
}

export function getRefreshToken(request: Request): string | undefined {
  return request.cookies?.[refreshCookieName] as string | undefined;
}
