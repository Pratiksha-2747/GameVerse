import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const games = [
  {
    slug: "tic-tac-toe",
    name: "Tic-Tac-Toe",
    description: "A classic two-player game of Xs and Os.",
    category: "TWO_PLAYER" as const,
    minPlayers: 2,
    maxPlayers: 2,
  },
  {
    slug: "connect-four",
    name: "Connect Four",
    description: "Drop discs and connect four before your opponent.",
    category: "TWO_PLAYER" as const,
    minPlayers: 2,
    maxPlayers: 2,
  },
  {
    slug: "memory-match",
    name: "Memory Match",
    description: "Find matching pairs in as few moves as possible.",
    category: "SINGLE_PLAYER" as const,
    minPlayers: 1,
    maxPlayers: 1,
  },
  {
    slug: "quiz-battle",
    name: "Quiz Battle",
    description: "Race other players to answer questions correctly.",
    category: "MULTIPLAYER" as const,
    minPlayers: 2,
    maxPlayers: 8,
  },
];

async function main() {
  for (const game of games) {
    await prisma.game.upsert({
      where: { slug: game.slug },
      update: {
        name: game.name,
        description: game.description,
        category: game.category,
        minPlayers: game.minPlayers,
        maxPlayers: game.maxPlayers,
      },
      create: game,
    });
  }

  const gameCount = await prisma.game.count();
  if (gameCount !== 4) {
    throw new Error(`Expected 4 games after seeding, found ${gameCount}`);
  }
  console.info("Seeded 4 games.");
}

main()
  .catch((error) => {
    console.error("Database seeding failed");
    console.error(error instanceof Error ? error.message : "Unknown seeding error");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
