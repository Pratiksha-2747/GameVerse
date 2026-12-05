import { useEffect, useState } from "react";
import { getHealth, type HealthResponse } from "../lib/api";

type HealthState =
  | { status: "loading" }
  | { status: "online"; health: HealthResponse }
  | { status: "offline"; message: string };

export default function Home() {
  const [healthState, setHealthState] = useState<HealthState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    getHealth(controller.signal)
      .then((health) => setHealthState({ status: "online", health }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        const message = error instanceof Error ? error.message : "Unable to check server status.";
        setHealthState({ status: "offline", message });
      });

    return () => controller.abort();
  }, []);

  const serverStatus = healthState.status === "online" ? "online" : "offline";
  const databaseStatus =
    healthState.status === "online"
      ? healthState.health.database
      : healthState.status === "loading"
        ? "loading"
        : "disconnected";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-slate-100">
      <div className="w-full max-w-md text-center">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-cyan-400">
          Welcome to
        </p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">GameVerse</h1>
        <section
          aria-label="Service status"
          className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-6 text-left shadow-xl shadow-black/20"
        >
          <h2 className="text-lg font-semibold">System status</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-400">Server</dt>
              <dd className="font-medium">Server: {serverStatus}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-400">Database</dt>
              <dd className="font-medium">Database: {databaseStatus}</dd>
            </div>
          </dl>
          {healthState.status === "loading" && (
            <p className="mt-4 text-sm text-slate-400" role="status">
              Checking service status…
            </p>
          )}
          {healthState.status === "offline" && (
            <p className="mt-4 text-sm text-rose-300" role="alert">
              {healthState.message}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
