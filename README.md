# Kestuva.fr backend

The Fastify back of kestuva.fr. Specs, plans, ADRs and the API contract live in [kestuva.fr.specs](https://github.com/cunk111/kestuva.fr.specs).

## Getting started

Requires Node.js 26 (see `.node-version`) and pnpm 12 (see `packageManager` in `package.json`).

```sh
pnpm install
cp .env.example .env
pnpm dev
```

The server then listens on http://127.0.0.1:4000. It has no route yet: every address answers `{"error":"not-found"}`.

Other commands: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:mutation`, `pnpm build`.
