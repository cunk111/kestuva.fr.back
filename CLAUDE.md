# kestuva.fr.back

@../kestuva.fr.specs/CONSTITUTION.md
@../kestuva.fr.specs/GLOSSARY.md

The specs, plans, tasks, ADRs and API contract live in `../kestuva.fr.specs`, cloned next to this repo (AM3).

## Stack

Fastify 5 on Node.js 26, pnpm 12, TypeScript 7 strict, Biome 2, Vitest 5, Drizzle ORM, PostgreSQL 18, Better Auth 1.

## Commands

- `pnpm install`: install dependencies from `pnpm-lock.yaml`.
- `pnpm dev`: start the server, and start it again after each change.
- `pnpm database:start`: start PostgreSQL with Podman.
- `pnpm database:migrate`: bring its tables up to date.
- `pnpm database:generate --name what-changes`: write a migration after a change in a `tables.ts`.
- `pnpm save-demo-user`: create the Demo User, or put back their name and password.
- `pnpm save-products`: put the Products of `content/products.json` in the database.
- `pnpm lint`: Biome format and lint check, with the rules between layers (A3).
- `pnpm typecheck`: TypeScript check.
- `pnpm test`: Vitest. Some tests start a PostgreSQL in a container (README).
- `pnpm test:mutation`: Stryker, on `domain/` (ADR 0008).
- `pnpm build`: production build, in `dist/`.

## Rules

- Read only the spec, plan and task you are working on, in `../kestuva.fr.specs/specs/`.
- Do not start subagents without Tom's approval.
