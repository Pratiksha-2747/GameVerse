# GameVerse

A real-time multiplayer game platform, starting with a clean client, server, and database foundation.

## Tech stack

- **Client:** React, TypeScript, Vite, Tailwind CSS, React Router
- **Server:** Node.js 20+, Express, TypeScript
- **Database:** PostgreSQL 16 with Prisma ORM
- **Testing:** Vitest, Supertest, React Testing Library
- **Code quality:** ESLint, Prettier, EditorConfig
- **Monorepo:** npm workspaces

## Prerequisites

- Node.js 20 or newer and npm
- Docker Desktop
- Git

## Local setup

1. Clone the repository and enter its folder:

   ```powershell
   git clone https://github.com/Pratiksha-2747/GameVerse.git
   Set-Location GameVerse
   ```

2. Install dependencies:

   ```powershell
   npm install
   ```

3. Create the local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Start PostgreSQL:

   ```powershell
   npm run db:up
   ```

5. Start the client and server:

   ```powershell
   npm run dev
   ```

   Open the Vite URL at <http://localhost:5173>. The API health endpoint is at
   <http://localhost:4000/api/health>.

The `.env.example` values are for local development only. Replace its placeholder secrets before
using this project in any deployed environment.

## Scripts

| Command               | Description                                       |
| --------------------- | ------------------------------------------------- |
| `npm run dev`         | Run the client and server together                |
| `npm run dev:client`  | Run only the Vite client                          |
| `npm run dev:server`  | Run only the Express server                       |
| `npm run build`       | Build both workspaces                             |
| `npm run lint`        | Lint the workspaces with the shared ESLint config |
| `npm run format`      | Format project files with Prettier                |
| `npm test`            | Run client and server tests                       |
| `npm run db:up`       | Start PostgreSQL in Docker                        |
| `npm run db:down`     | Stop PostgreSQL in Docker                         |
| `npm run db:generate` | Generate the Prisma client                        |
| `npm run db:migrate`  | Create and apply Prisma migrations                |
| `npm run db:seed`     | Seed the four starter games                       |

## Folder structure

```text
gameverse/
  client/
    src/
      components/
      hooks/
      lib/
      pages/
      App.tsx
      main.tsx
  server/
    prisma/
      schema.prisma
    src/
      config/
      controllers/
      middlewares/
      routes/
      services/
      utils/
      app.ts
      server.ts
    tests/
  docker-compose.yml
  package.json
  .env.example
  README.md
```

## Roadmap

- [ ] Authentication
- [ ] Rooms
- [ ] Sockets
- [ ] Games
- [ ] Stats
- [ ] Admin
- [ ] Deployment
