import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/utils/prisma.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GET /api/games", () => {
  it("returns active games with public fields", async () => {
    vi.spyOn(prisma.game, "findMany").mockResolvedValue([
      {
        id: "game-1",
        slug: "tic-tac-toe",
        name: "Tic-Tac-Toe",
        description: "Classic strategy.",
        category: "TWO_PLAYER",
        minPlayers: 2,
        maxPlayers: 2,
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    const response = await request(app).get("/api/games");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: [
        expect.objectContaining({
          slug: "tic-tac-toe",
          minPlayers: 2,
          maxPlayers: 2,
        }),
      ],
    });
  });
});
