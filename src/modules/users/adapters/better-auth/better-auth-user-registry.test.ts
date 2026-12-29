import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { startPostgres } from "../../../../shared/database/testing/start-postgres.ts"
import { describeUserRegistry } from "../testing/describe-user-registry.ts"
import { betterAuthUserRegistry } from "./better-auth-user-registry.ts"
import { createAuth } from "./create-auth.ts"
import { accounts, users } from "./tables.ts"

let postgres: Awaited<ReturnType<typeof startPostgres>>
// The first time, the image is downloaded.
beforeAll(async () => {
	postgres = await startPostgres()
}, 120_000)
afterAll(() => postgres?.stop())

async function openEmptyRegistry() {
	// Their accounts go with them.
	await postgres.database.delete(users)
	const auth = createAuth(postgres.database, {
		siteUrl: "http://localhost:3000",
		secret: "a fictional secret, for the tests only",
	})
	return { auth, registry: betterAuthUserRegistry(auth) }
}

describeUserRegistry(
	"Better Auth on PostgreSQL",
	async () => (await openEmptyRegistry()).registry,
)

describe("betterAuthUserRegistry", () => {
	const robinson = {
		name: "Robinson Crusoe",
		email: "robinson@example.com",
		password: "a fictional password",
	}
	const readAccounts = () => postgres.database.select().from(accounts)

	it("stores a password that nobody can read, and that Better Auth can check (spec 009, AC4.2)", async () => {
		const { auth, registry } = await openEmptyRegistry()
		await registry.save(robinson)

		const stored = await readAccounts()

		expect(stored).toHaveLength(1)
		expect(JSON.stringify(stored)).not.toContain(robinson.password)
		const { password } = await auth.$context
		const hash = stored[0]?.password ?? ""
		expect(await password.verify({ hash, password: "wrong" })).toBe(false)
		expect(await password.verify({ hash, password: robinson.password })).toBe(
			true,
		)
	})

	it("replaces the password of a User who already exists (plan 009, D10)", async () => {
		const { auth, registry } = await openEmptyRegistry()
		await registry.save(robinson)

		await registry.save({ ...robinson, password: "another password" })

		const stored = await readAccounts()
		expect(stored).toHaveLength(1)
		const { password } = await auth.$context
		const hash = stored[0]?.password ?? ""
		expect(await password.verify({ hash, password: "another password" })).toBe(
			true,
		)
	})

	it("repairs a User left without a password by a run that stopped half way", async () => {
		const { registry } = await openEmptyRegistry()
		const { id } = await registry.save(robinson)
		await postgres.database.delete(accounts)

		expect(await registry.save(robinson)).toEqual({ id, name: robinson.name })
		expect(await readAccounts()).toHaveLength(1)
	})
})
