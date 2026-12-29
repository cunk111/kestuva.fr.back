import { spawnSync } from "node:child_process"
import { copyFile, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

const DOMAIN = "src/modules/users/domain"
const APPLICATION = "src/modules/users/application"
const ADAPTER = "src/modules/users/adapters/http"

// A3 is written as Biome rules, in biome.json. These tests break each one on purpose, so that a rule that no
// longer catches anything is noticed.
const CASES = [
	{ from: DOMAIN, to: "./name.ts", isAllowed: true },
	{ from: DOMAIN, to: "../application/current-user.ts", isAllowed: false },
	{ from: DOMAIN, to: "../../cart/domain/cart.ts", isAllowed: false },
	{ from: DOMAIN, to: "../../../shared/domain/result.ts", isAllowed: true },
	{ from: DOMAIN, to: "../../../shared/http/server.ts", isAllowed: false },
	{ from: DOMAIN, to: "fastify", isAllowed: false },
	{ from: DOMAIN, to: "node:fs", isAllowed: false },
	{ from: APPLICATION, to: "./current-user.ts", isAllowed: true },
	{ from: APPLICATION, to: "../domain/user.ts", isAllowed: true },
	{
		from: APPLICATION,
		to: "../../../shared/domain/result.ts",
		isAllowed: true,
	},
	{ from: APPLICATION, to: "../adapters/http/routes.ts", isAllowed: false },
	{ from: APPLICATION, to: "../../cart/domain/cart.ts", isAllowed: false },
	{ from: APPLICATION, to: "drizzle-orm", isAllowed: false },
	{ from: ADAPTER, to: "fastify", isAllowed: true },
	{ from: ADAPTER, to: "../../domain/user.ts", isAllowed: true },
	{ from: ADAPTER, to: "../../application/get-user.ts", isAllowed: true },
	{ from: ADAPTER, to: "../in-memory/users.ts", isAllowed: true },
	{ from: ADAPTER, to: "../../../../shared/server.ts", isAllowed: true },
	{
		from: ADAPTER,
		to: "../../../cart/application/get-cart.ts",
		isAllowed: true,
	},
	{ from: ADAPTER, to: "../../../cart/domain/cart.ts", isAllowed: false },
	{
		from: ADAPTER,
		to: "../../../cart/adapters/http/routes.ts",
		isAllowed: false,
	},
]

const fileOf = (index: number, from: string) => `${from}/case-${index}.ts`

describe("the rules between layers", () => {
	let folder = ""
	let output = ""

	beforeAll(async () => {
		folder = await mkdtemp(join(tmpdir(), "layers-"))
		await copyFile("biome.json", join(folder, "biome.json"))
		for (const [index, { from, to }] of CASES.entries()) {
			const file = join(folder, fileOf(index, from))
			await mkdir(dirname(file), { recursive: true })
			await writeFile(file, `import { it } from "${to}"\n\nit()\n`)
		}
		const { stdout } = spawnSync(
			resolve("node_modules/.bin/biome"),
			[
				"lint",
				"--vcs-enabled=false",
				"--only=style/noRestrictedImports",
				"--max-diagnostics=none",
				"--reporter=github",
			],
			{ cwd: folder, encoding: "utf8" },
		)
		output = stdout
	})

	afterAll(() => rm(folder, { recursive: true, force: true }))

	for (const [index, { from, to, isAllowed }] of CASES.entries()) {
		it(`${isAllowed ? "allows" : "refuses"} ${to} in ${from}`, () => {
			expect(output.includes(fileOf(index, from))).toBe(!isAllowed)
		})
	}
})
