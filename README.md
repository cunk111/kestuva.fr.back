# Kestuva.fr backend

The Fastify back of kestuva.fr. Specs, plans, ADRs and the API contract live in [kestuva.fr.specs](https://github.com/cunk111/kestuva.fr.specs).

## Getting started

Requires Node.js 26 (see `.node-version`) and pnpm 12 (see `packageManager` in `package.json`).

The API contract is a package on GitHub Packages, which asks for a token even to read. See "Install it" in [its README](https://github.com/cunk111/kestuva.fr.specs/blob/main/contract/README.md).

PostgreSQL runs in a container, with Podman. On a Mac, start its machine first: `podman machine start`.

```sh
pnpm install
cp .env.example .env
pnpm database:start
pnpm database:migrate
pnpm save-demo-user
pnpm dev
```

The server then listens on http://127.0.0.1:4000. Try http://127.0.0.1:4000/demo-user.

The next times, `pnpm database:start` and `pnpm dev` are enough: the data stays in a Podman volume. Run `pnpm database:migrate` again after a pull that brings a new file in `migrations/`.

## Tests

Some tests start their own PostgreSQL, so they need Podman too, and its address. On a Mac, once in each terminal, or in `~/.zshrc`:

```sh
export DOCKER_HOST=unix://$(podman machine inspect --format '{{.ConnectionInfo.PodmanSocket.Path}}')
```

Other commands: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:mutation`, `pnpm build`.

## Changing the tables

Change `tables.ts` in the module, then `pnpm database:generate --name what-changes` writes the SQL. Read it before you commit it, and never change a migration that is on `main`.
