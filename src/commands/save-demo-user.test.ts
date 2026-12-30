import { execFile } from "node:child_process"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { users } from "../modules/users/adapters/better-auth/tables.ts"
import { startPostgres } from "../shared/database/testing/start-postgres.ts"

const run = promisify(execFile)

let postgres: Awaited<ReturnType<typeof startPostgres>>
// The first time, the image is downloaded.
beforeAll(async () => {
	postgres = await startPostgres()
}, 120_000)
afterAll(() => postgres?.stop())

// As a person would, in another process.
const command = (name: string, env: Record<string, string> = {}) =>
	run(
		process.execPath,
		[fileURLToPath(new URL(`${name}.ts`, import.meta.url))],
		{
			env: {
				NODE_ENV: "development",
				HOST: "127.0.0.1",
				PORT: "4000",
				SITE_URL: "http://localhost:3000",
				DATABASE_URL: postgres.url,
				AUTH_SECRET: "a fictional secret, for the tests only",
				DEMO_USER_NAME: "Robinson Crusoe",
				DEMO_USER_EMAIL: "robinson@example.com",
				DEMO_USER_PASSWORD: "a fictional password",
				...env,
			},
		},
	)

describe("Commands", () => {
	it("leave a database that is up to date as it is", async () => {
		const { stdout } = await command("migrate-database")

		expect(stdout).toContain("up to date")
	})

	it("leave one Demo User after two runs, with the last name (plan 009, D10)", async () => {
		const first = await command("save-demo-user")
		const second = await command("save-demo-user", { DEMO_USER_NAME: "Friday" })

		expect(await postgres.database.select().from(users)).toEqual([
			expect.objectContaining({
				name: "Friday",
				email: "robinson@example.com",
			}),
		])
		const said = [first, second].flatMap(({ stdout, stderr }) => [
			stdout,
			stderr,
		])
		expect(said.join()).not.toMatch(/robinson@|fictional/)
	})

	it("refuse a name that breaks the rule of the domain, and say which variable is wrong", async () => {
		await expect(
			command("save-demo-user", { DEMO_USER_NAME: "a".repeat(51) }),
		).rejects.toThrow("DEMO_USER_NAME: name-too-long")
	})

	it("say why the database does not answer, and not whom they looked for (AC4.2)", async () => {
		// Nothing listens on this port.
		const run = command("save-demo-user", {
			DATABASE_URL: "postgres://nobody@127.0.0.1:1/nothing",
		})

		await expect(run).rejects.toMatchObject({
			code: 1,
			stderr: expect.stringContaining("ECONNREFUSED"),
		})
		await expect(run).rejects.toMatchObject({
			stderr: expect.not.stringContaining("robinson@"),
		})
	})
})
