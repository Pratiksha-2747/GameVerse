import { prisma } from "../utils/prisma.js";

export function listActiveGames() {
  return prisma.game.findMany({
    where: { isActive: true },
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      category: true,
      minPlayers: true,
      maxPlayers: true,
    },
    orderBy: { name: "asc" },
  });
}
