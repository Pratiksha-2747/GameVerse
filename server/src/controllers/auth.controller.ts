import type { NextFunction, Request, Response } from "express";
import { clearAuthCookies, getRefreshToken } from "../utils/cookies.js";
import { AppError } from "../utils/AppError.js";
import {
  login,
  refresh,
  register,
  serializeUser,
  setAuthCookies,
} from "../services/auth.service.js";

export async function registerController(request: Request, response: Response, next: NextFunction) {
  try {
    const user = await register(request.body);
    setAuthCookies(response, user.id, user.tokenVersion);
    response.status(201).json({ success: true, data: serializeUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function loginController(request: Request, response: Response, next: NextFunction) {
  try {
    const user = await login(request.body.identifier, request.body.password);
    setAuthCookies(response, user.id, user.tokenVersion);
    response.json({ success: true, data: serializeUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function refreshController(request: Request, response: Response, next: NextFunction) {
  try {
    const refreshToken = getRefreshToken(request);
    if (!refreshToken) {
      throw new AppError(401, "UNAUTHORIZED", "Invalid refresh token");
    }
    const user = await refresh(refreshToken);
    setAuthCookies(response, user.id, user.tokenVersion);
    response.json({ success: true, data: serializeUser(user) });
  } catch (error) {
    clearAuthCookies(response);
    next(
      error instanceof AppError
        ? error
        : new AppError(401, "UNAUTHORIZED", "Invalid refresh token"),
    );
  }
}

export function logoutController(_request: Request, response: Response) {
  clearAuthCookies(response);
  response.json({ success: true, data: { message: "Logged out" } });
}

export function meController(request: Request, response: Response) {
  if (!request.user) {
    response.status(401).json({
      success: false,
      error: { message: "Authentication required", code: "UNAUTHORIZED" },
    });
    return;
  }
  response.json({
    success: true,
    data: {
      id: request.user.id,
      username: request.user.username,
      email: request.user.email,
      role: request.user.role,
      createdAt: request.user.createdAt,
    },
  });
}
