import { Router } from "express";
import { healthRouter } from "./health.js";
import { authRouter } from "./auth.routes.js";
import { gamesRouter } from "./games.routes.js";

export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/games", gamesRouter);
