import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/utils/prisma.js";

describe("GET /api/health", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reports the server and mocked database as healthy", async () => {
    vi.spyOn(prisma, "$queryRaw").mockResolvedValue([{ "?column?": 1 }]);

    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      status: "ok",
      uptime: expect.any(Number),
      database: "connected",
    });
  });

  it("reports database connectivity failures without failing the health endpoint", async () => {
    vi.spyOn(prisma, "$queryRaw").mockRejectedValue(new Error("database unavailable"));

    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.database).toBe("disconnected");
  });
});

describe("404 handler", () => {
  it("returns the standard error response for unknown routes", async () => {
    const response = await request(app).get("/not-found");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      error: {
        message: "Route not found",
        code: "NOT_FOUND",
      },
    });
  });
});
