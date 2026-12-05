import { app } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./utils/prisma.js";

const server = app.listen(env.PORT, () => {
  console.info(`GameVerse server listening on port ${env.PORT}`);
});

let isShuttingDown = false;

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  console.info(`${signal} received; shutting down gracefully`);

  try {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  } catch (error) {
    console.error("Failed to close the HTTP server cleanly", error);
    process.exitCode = 1;
  }

  try {
    await prisma.$disconnect();
  } catch (error) {
    console.error("Failed to disconnect Prisma cleanly", error);
    process.exitCode = 1;
  }
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
