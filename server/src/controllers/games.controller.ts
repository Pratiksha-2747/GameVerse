import type { NextFunction, Request, Response } from "express";
import { listActiveGames } from "../services/games.service.js";

export async function listGames(_request: Request, response: Response, next: NextFunction) {
  try {
    const games = await listActiveGames();
    response.json({ success: true, data: games });
  } catch (error) {
    next(error);
  }
}
