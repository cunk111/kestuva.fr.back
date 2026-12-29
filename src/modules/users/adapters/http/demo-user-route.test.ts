import { Writable } from "node:stream"
import { describe, expect, it } from "vitest"
import { createServer } from "../../../../shared/http/create-server.ts"
import { contractProblems } from "../../../../shared/http/testing/contract-problems.ts"
import { serveDemoUser } from "./demo-user-route.ts"

describe("GET /demo-user", () => {
	it("gives the email and the password of the Demo User (AC2.2)", async () => {
		const server = createServer(
			new Writable({ write: (_chunk, _encoding, done) => done() }),
		)
		const credentials = { email: "demo@example.com", password: "fictional" }
		serveDemoUser(server, credentials)

		const response = await server.inject("/demo-user")

		expect(response.statusCode).toBe(200)
		expect(response.json()).toEqual(credentials)
		expect(contractProblems("getDemoUserCredentials", response)).toEqual([])
	})
})
