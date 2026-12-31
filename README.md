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
pnpm save-products
pnpm dev
```

The server then listens on http://127.0.0.1:4000. Try http://127.0.0.1:4000/demo-user.

The next times, `pnpm database:start` and `pnpm dev` are enough: the data stays in a Podman volume. Run `pnpm database:migrate` again after a pull that brings a new file in `migrations/`, and `pnpm save-products` after a change in `content/products.json`.

## Tests

Some tests start their own PostgreSQL, so they need Podman too, and its address. On a Mac, once in each terminal, or in `~/.zshrc`:

```sh
export DOCKER_HOST=unix://$(podman machine inspect --format '{{.ConnectionInfo.PodmanSocket.Path}}')
```

Other commands: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:mutation`, `pnpm build`.

## The image

After each merge, the CI publishes `ghcr.io/cunk111/kestuva.fr.back`, with two tags: the commit, which never moves, and `main`, the last one. The same image runs four things:

| Command                             | Does                                                        |
| ----------------------------------- | ----------------------------------------------------------- |
| none                                | Starts the server                                           |
| `dist/commands/migrate-database.js` | Brings the tables up to date                                |
| `dist/commands/save-demo-user.js`   | Creates the Demo User, or puts back their name and password |
| `dist/commands/save-products.js`    | Puts the Products of `content/products.json` in the Shop    |

All four read the variables of `.env.example`. `scripts/try-image.sh` runs them one after the other on an empty database, as the CI does before it publishes:

```sh
podman build --secret id=npmrc,src=$HOME/.npmrc --tag kestuva-back:try --file Containerfile .
scripts/try-image.sh kestuva-back:try
```

## Adding a Product

Add it to `content/products.json`, where the order is that of the Catalogue, then run `pnpm save-products`. The command first checks the whole file: if one Product is wrong, it says why and saves nothing.

- `id` is a part of the address of the Product. It never changes.
- `euroCents` is the price in cents: 2400 for 24 €. The back works out the Doubloons.
- `stock` counts for a new Product only. For the others, the database keeps the real one.
- `pictureDescription` is what a screen reader says instead of the picture.

A Product taken out of the file leaves the Shop.

## Changing the tables

Change `tables.ts` in the module, then `pnpm database:generate --name what-changes` writes the SQL. Read it before you commit it, and never change a migration that is on `main`.
