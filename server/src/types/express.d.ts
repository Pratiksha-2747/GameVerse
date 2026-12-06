import type { AccountStatus, Role } from "@prisma/client";

declare global {
  namespace Express {
    interface User {
      id: string;
      username: string;
      email: string;
      role: Role;
      status: AccountStatus;
      tokenVersion: number;
      createdAt: Date;
    }

    interface Request {
      user?: Express.User;
    }
  }
}

export {};
