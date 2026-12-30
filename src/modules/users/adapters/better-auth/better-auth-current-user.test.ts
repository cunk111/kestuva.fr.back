import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { startPostgres } from "../../../../shared/database/testing/start-postgres.ts"
import { describeCurrentUser } from "../testing/describe-current-user.ts"
import { openSite } from "../testing/open-site.ts"
import { betterAuthCurrentUser } from "./better-auth-current-user.ts"
import { sessions } from "./tables.ts"

let postgres: Awaited<ReturnType<typeof startPostgres>>
// The first time, the image is downloaded.
beforeAll(async () => {
	postgres = await startPostgres()
}, 120_000)
afterAll(() => postgres?.stop())

describeCurrentUser("Better Auth on PostgreSQL", {
	fromUser: async () => {
		const { auth, user, signInAndKeepCookie } = await openSite(
			postgres.database,
		)
		const cookie = await signInAndKeepCookie()
		return { user, currentUser: betterAuthCurrentUser(auth, cookie) }
	},
	fromVisitor: async () => {
		const { auth } = await openSite(postgres.database)
		return betterAuthCurrentUser(auth, undefined)
	},
})

describe("betterAuthCurrentUser", () => {
	it("finds nobody behind a cookie that somebody made up", async () => {
		const { auth, signInAndKeepCookie } = await openSite(postgres.database)
		const cookie = await signInAndKeepCookie()
		const [session] = await postgres.database.select().from(sessions)
		const name = cookie.split("=")[0]

		// Even with the token of a real session: the signature is missing.
		const forged = `${name}=${session?.token}.${"A".repeat(43)}%3D`

		expect(await betterAuthCurrentUser(auth, forged).find()).toBeNull()
	})

	it("leaves the end of the session as it is: the cookie would not follow", async () => {
		const { auth, signInAndKeepCookie } = await openSite(postgres.database)
		const cookie = await signInAndKeepCookie()
		const before = await postgres.database.select().from(sessions)

		expect(await betterAuthCurrentUser(auth, cookie).find()).not.toBeNull()

		expect(before).toHaveLength(1)
		expect(await postgres.database.select().from(sessions)).toEqual(before)
	})
})
