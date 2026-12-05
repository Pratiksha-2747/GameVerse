import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Home from "./Home";

describe("Home", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the title and service status returned by the API", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: true,
            status: "ok",
            uptime: 1.5,
            database: "connected",
          }),
          { headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    render(<Home />);

    expect(screen.getByRole("heading", { name: "GameVerse" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Server: online")).toBeInTheDocument());
    expect(screen.getByText("Database: connected")).toBeInTheDocument();
  });
});
