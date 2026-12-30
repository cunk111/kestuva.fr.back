import type { LightMyRequestResponse } from "fastify"
import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	it,
	vi,
} from "vitest"
import { openDatabase } from "../../../../shared/database/database.ts"
import { startPostgres } from "../../../../shared/database/testing/start-postgres.ts"
import { contractProblems } from "../../../../shared/http/testing/contract-problems.ts"
import { sessions } from "../better-auth/tables.ts"
import {
	createSite,
	newAddress,
	openSite,
	robinson,
} from "../testing/open-site.ts"

const SEVEN_DAYS = 7 * 24 * 60 * 60

let postgres: Awaited<ReturnType<typeof startPostgres>>
// The first time, the image is downloaded.
beforeAll(async () => {
	postgres = await startPostgres()
}, 120_000)
afterAll(() => postgres?.stop())
afterEach(() => {
	vi.useRealTimers()
	vi.restoreAllMocks()
})

// Only the date: the connection to the database needs real timers.
const goTo = (date: string) =>
	vi.useFakeTimers({ now: new Date(date), toFake: ["Date"] })

const readSessions = () => postgres.database.select().from(sessions)

function expectAnswer(
	operationId: string,
	response: LightMyRequestResponse,
	status: number,
	body: unknown,
) {
	expect(response.statusCode).toBe(status)
	expect(response.json()).toEqual(body)
	expect(contractProblems(operationId, response)).toEqual([])
}

const signedIn = { user: { name: robinson.name } }
const nobody = { user: null }

describe("POST /session", () => {
	it("gives the name, and a cookie that JavaScript cannot read (AC1.1)", async () => {
		const { signIn } = await openSite(postgres.database)

		const response = await signIn()

		expectAnswer("signIn", response, 200, signedIn)
		expect(response.cookies).toEqual([
			{
				name: "__Secure-kestuva.session_token",
				value: expect.any(String),
				httpOnly: true,
				secure: true,
				sameSite: "Lax",
				path: "/",
				maxAge: SEVEN_DAYS,
			},
		])
	})

	it("never writes the token of the session in the answer (ADR 0005)", async () => {
		const { signIn } = await openSite(postgres.database)

		const response = await signIn()

		const [session] = await readSessions()
		expect(session?.token).toEqual(expect.any(String))
		expect(response.body).not.toContain(session?.token)
	})

	it("accepts the email however it is capitalised", async () => {
		const { signIn } = await openSite(postgres.database)

		const response = await signIn({ email: "Robinson@Example.com" })

		expectAnswer("signIn", response, 200, signedIn)
	})

	it("gives the same answer to a wrong email and to a wrong password (AC1.2)", async () => {
		const { signIn } = await openSite(postgres.database)

		const answers = [
			await signIn({ email: "friday@example.com" }),
			await signIn({ email: "not an email" }),
			await signIn({ password: "wrong" }),
		]

		for (const answer of answers) {
			expectAnswer("signIn", answer, 401, { error: "wrong-credentials" })
			expect(answer.cookies).toEqual([])
		}
		expect(await readSessions()).toEqual([])
	})

	it("refuses the eleventh attempt from one place, even with the right password (AC4.1)", async () => {
		const { signIn } = await openSite(postgres.database)
		const address = newAddress()
		for (let attempt = 1; attempt <= 10; attempt++) {
			const { statusCode } = await signIn({ password: "wrong" }, address)
			expect(statusCode).toBe(401)
		}

		const refused = await signIn({}, address)

		expectAnswer("signIn", refused, 429, { error: "too-many-attempts" })
		const wait = Number(refused.headers["retry-after"])
		expect(wait).toBeGreaterThan(290)
		expect(wait).toBeLessThanOrEqual(300)
		expect((await signIn()).statusCode).toBe(200)
	})

	it("accepts the right password again after 5 minutes (AC4.1)", async () => {
		const { signIn } = await openSite(postgres.database)
		const address = newAddress()
		goTo("2026-06-01T12:00:00Z")
		for (let attempt = 1; attempt <= 11; attempt++) {
			await signIn({ password: "wrong" }, address)
		}
		goTo("2026-06-01T12:04:59Z")
		expect((await signIn({}, address)).statusCode).toBe(429)

		goTo("2026-06-01T12:05:01Z")

		expect((await signIn({}, address)).statusCode).toBe(200)
	})

	it("is not fooled by an address that the browser adds itself", async () => {
		const { signIn } = await openSite(postgres.database)
		const address = newAddress()
		for (let attempt = 1; attempt <= 10; attempt++) {
			await signIn({ password: "wrong" }, `${newAddress()}, ${address}`)
		}

		const refused = await signIn({}, `${newAddress()}, ${address}`)

		expect(refused.statusCode).toBe(429)
	})

	it("refuses what another site could make a browser send without asking", async () => {
		const { server } = await openSite(postgres.database)

		const response = await server.inject({
			method: "POST",
			url: "/session",
			headers: { "content-type": "text/plain" },
			payload: JSON.stringify({
				email: robinson.email,
				password: robinson.password,
			}),
		})

		expectAnswer("signIn", response, 400, { error: "invalid-request" })
	})

	it("uses a cookie that a phone accepts, in development over plain http (D14)", async () => {
		const { signIn } = await openSite(postgres.database, {
			siteUrl: "http://localhost:3000",
		})

		const [cookie] = (await signIn()).cookies

		expect(cookie).toMatchObject({
			name: "kestuva.session_token",
			httpOnly: true,
			sameSite: "Lax",
		})
		expect(cookie).not.toHaveProperty("secure")
	})
})

describe("GET /session", () => {
	it("gives the name of the signed-in User", async () => {
		const { signInAndKeepCookie, visit } = await openSite(postgres.database)

		const response = await visit(await signInAndKeepCookie())

		expectAnswer("getSession", response, 200, signedIn)
	})

	it("says that a Visitor is nobody", async () => {
		const { visit } = await openSite(postgres.database)

		expectAnswer("getSession", await visit(), 200, nobody)
	})

	it("is never answered from a cache, which would bring back a User who left (AC3.2)", async () => {
		const { visit } = await openSite(postgres.database)

		expect((await visit()).headers["cache-control"]).toBe("no-store")
	})

	it("starts the 7 days again at each visit (AC1.5)", async () => {
		const { signInAndKeepCookie, visit } = await openSite(postgres.database)
		goTo("2026-06-01T12:00:00Z")
		const cookie = await signInAndKeepCookie()

		goTo("2026-06-07T12:00:00Z")
		const sixthDay = await visit(cookie)
		goTo("2026-06-13T12:00:00Z")
		const sixDaysLater = await visit(cookie)

		expectAnswer("getSession", sixthDay, 200, signedIn)
		expect(sixthDay.cookies).toEqual([
			expect.objectContaining({ maxAge: SEVEN_DAYS, httpOnly: true }),
		])
		expectAnswer("getSession", sixDaysLater, 200, signedIn)
	})

	it("starts them again even a minute after the last visit (AC1.5)", async () => {
		const { signInAndKeepCookie, visit } = await openSite(postgres.database)
		goTo("2026-06-01T12:00:00Z")
		const cookie = await signInAndKeepCookie()

		goTo("2026-06-01T12:01:00Z")
		await visit(cookie)

		expect((await readSessions()).map(({ expiresAt }) => expiresAt)).toEqual([
			new Date("2026-06-08T12:01:00Z"),
		])
	})

	it("forgets a User who did not come for 7 days (AC1.5)", async () => {
		const { signInAndKeepCookie, visit } = await openSite(postgres.database)
		goTo("2026-06-01T12:00:00Z")
		const cookie = await signInAndKeepCookie()

		goTo("2026-06-08T12:00:01Z")

		expectAnswer("getSession", await visit(cookie), 200, nobody)
	})

	it("has no limit, since every page asks it", async () => {
		const { visit } = await openSite(postgres.database)

		const answers = await Promise.all(
			Array.from({ length: 150 }, () => visit()),
		)

		expect(new Set(answers.map(({ statusCode }) => statusCode))).toEqual(
			new Set([200]),
		)
	})
})

describe("DELETE /session", () => {
	it("makes the old cookie worth nothing, and removes it (AC3.2)", async () => {
		const { signInAndKeepCookie, signOut, visit } = await openSite(
			postgres.database,
		)
		const cookie = await signInAndKeepCookie()

		const response = await signOut(cookie)

		expect(response.statusCode).toBe(204)
		expect(contractProblems("signOut", response)).toEqual([])
		expect(response.cookies).toContainEqual(
			expect.objectContaining({
				name: "__Secure-kestuva.session_token",
				value: "",
				maxAge: 0,
			}),
		)
		expect(await readSessions()).toEqual([])
		expectAnswer("getSession", await visit(cookie), 200, nobody)
	})

	it("leaves the User signed in on another device", async () => {
		const { signInAndKeepCookie, signOut, visit } = await openSite(
			postgres.database,
		)
		const computer = await signInAndKeepCookie()
		const phone = await signInAndKeepCookie()

		await signOut(computer)

		expectAnswer("getSession", await visit(phone), 200, signedIn)
	})

	it("does nothing for a Visitor, and is not an error", async () => {
		const { signOut } = await openSite(postgres.database)

		const response = await signOut()

		expect(response.statusCode).toBe(204)
		expect(contractProblems("signOut", response)).toEqual([])
	})
})

describe("The site", () => {
	it("hides every route of Better Auth, signing up and changing the password among them (AC2.4)", async () => {
		const { auth, server, signInAndKeepCookie } = await openSite(
			postgres.database,
		)
		const cookie = await signInAndKeepCookie()
		// Read from the library, so that a route added by a new version is tested too.
		const paths = Object.values(auth.api).flatMap(({ path }) => path ?? [])
		expect(paths).toEqual(
			expect.arrayContaining(["/sign-up/email", "/change-password"]),
		)

		const open: string[] = []
		for (const path of paths.flatMap((path) => [path, `/api/auth${path}`])) {
			for (const method of ["GET", "POST"] as const) {
				const { statusCode } = await server.inject({
					method,
					url: path,
					headers: { cookie },
					...(method === "POST" && { payload: {} }),
				})
				if (statusCode !== 404) open.push(`${method} ${path}: ${statusCode}`)
			}
		}

		expect(open).toEqual([])
	})

	it("stores neither the IP address nor the browser of anybody (SEC7)", async () => {
		const { signIn } = await openSite(postgres.database)

		await signIn()

		expect(await readSessions()).toEqual([
			expect.objectContaining({ ipAddress: null, userAgent: null }),
		])
	})

	it("logs neither an email, a password, a token nor an IP address (AC4.2)", async () => {
		const { signIn, visit, signOut, logs } = await openSite(postgres.database)
		const address = newAddress()

		await signIn({ password: "a wrong password" }, address)
		await signIn({ email: "friday@example.com" }, address)
		const [cookie] = (await signIn({}, address)).cookies
		const [session] = await readSessions()
		await visit(`${cookie?.name}=${cookie?.value}`)
		await signOut(`${cookie?.name}=${cookie?.value}`)

		expect(logs.join("")).toContain("Invalid password")
		const secrets = [
			"example.com",
			robinson.password,
			"a wrong password",
			address,
			String(session?.token),
		]
		for (const secret of secrets) {
			expect(logs.join("")).not.toContain(secret)
		}
	})

	it("says nothing of the person when the database is down, wherever it writes (AC4.2)", async () => {
		const written = vi.spyOn(console, "error").mockImplementation(() => {})
		const up = await openSite(postgres.database)
		const cookie = await up.signInAndKeepCookie()
		const [session] = await readSessions()
		// Nothing listens on this port.
		const down = createSite(
			openDatabase("postgres://nobody@127.0.0.1:1/nothing"),
		)

		const answers = [
			await down.signIn(),
			await down.visit(cookie),
			await down.signOut(cookie),
		]

		for (const answer of answers) {
			expect(answer.statusCode).toBe(500)
			expect(answer.json()).toEqual({ error: "unexpected" })
		}
		const logs = down.logs.join("")
		expect(logs).toContain("ECONNREFUSED")
		expect(logs).not.toContain("robinson")
		expect(session?.token).toEqual(expect.any(String))
		expect(logs).not.toContain(session?.token)
		expect(written).not.toHaveBeenCalled()
	})
})
