# kestuva.fr.back

@../kestuva.fr.specs/CONSTITUTION.md
@../kestuva.fr.specs/GLOSSARY.md

The specs, plans, tasks, ADRs and API contract live in `../kestuva.fr.specs`, cloned next to this repo (AM3).

## Stack

Fastify 5 on Node.js 26, pnpm 12, TypeScript 7 strict, Biome 2, Vitest 5. To come: Drizzle ORM, PostgreSQL, Better Auth 1.

## Commands

- `pnpm install`: install dependencies from `pnpm-lock.yaml`.
- `pnpm dev`: start the server, and start it again after each change.
- `pnpm lint`: Biome format and lint check, with the rules between layers (A3).
- `pnpm typecheck`: TypeScript check.
- `pnpm test`: Vitest.
- `pnpm test:mutation`: Stryker, on `domain/` (ADR 0008).
- `pnpm build`: production build, in `dist/`.

## Rules

- Read only the spec, plan and task you are working on, in `../kestuva.fr.specs/specs/`.
- Do not start subagents without Tom's approval.
