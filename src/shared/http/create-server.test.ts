import { Writable } from "node:stream"
import { describe, expect, it } from "vitest"
import { createServer } from "./create-server.ts"

function createLoggedServer() {
	const lines: string[] = []
	const logs = new Writable({
		write(chunk, _encoding, done) {
			lines.push(String(chunk))
			done()
		},
	})
	return { server: createServer(logs), lines }
}

describe("createServer", () => {
	it("answers 404 to an unknown address", async () => {
		const { server } = createLoggedServer()

		const response = await server.inject("/nothing-here")

		expect(response.statusCode).toBe(404)
		expect(response.json()).toEqual({ error: "not-found" })
	})

	it("says nothing about an unexpected error to the caller, and logs it", async () => {
		const { server, lines } = createLoggedServer()
		server.get("/broken", () => {
			throw new Error("the database password is wrong")
		})

		const response = await server.inject("/broken")

		expect(response.statusCode).toBe(500)
		expect(response.json()).toEqual({ error: "unexpected" })
		expect(lines.join("")).toContain("the database password is wrong")
	})

	it("keeps the status of a request that Fastify refuses", async () => {
		const { server } = createLoggedServer()
		server.post("/form", () => "never reached")

		const response = await server.inject({
			method: "POST",
			url: "/form",
			headers: { "content-type": "application/json" },
			payload: "{ not json",
		})

		expect(response.statusCode).toBe(400)
		expect(response.json()).toEqual({ error: "invalid-request" })
	})

	it("logs neither a password, a cookie, an email nor an IP address", async () => {
		const { server, lines } = createLoggedServer()
		server.post("/form", (request) => {
			request.log.info({ headers: request.headers, body: request.body }, "sent")
			return {}
		})

		await server.inject({
			method: "POST",
			url: "/form?email=demo@example.com",
			remoteAddress: "203.0.113.7",
			headers: { cookie: "session=abc123" },
			payload: { email: "demo@example.com", password: "island" },
		})

		const logs = lines.join("")
		expect(logs).toContain("sent")
		expect(logs).toContain("/form")
		for (const secret of ["demo", "island", "abc123", "203.0.113.7"]) {
			expect(logs).not.toContain(secret)
		}
	})
})
