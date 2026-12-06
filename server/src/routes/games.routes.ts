import { Router } from "express";
import { listGames } from "../controllers/games.controller.js";

export const gamesRouter = Router();

gamesRouter.get("/", listGames);
