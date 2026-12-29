import { Writable } from "node:stream"
import { describe, expect, it } from "vitest"
import { findOperation } from "./contract.ts"
import { contractRoute } from "./contract-route.ts"
import { createServer } from "./create-server.ts"
import { contractProblems } from "./testing/contract-problems.ts"

const nowhere = new Writable({ write: (_chunk, _encoding, done) => done() })

function createSignInServer() {
	const received: unknown[] = []
	const server = createServer(nowhere)
	contractRoute(server, "signIn", (body) => {
		received.push(body)
		return {
			status: 200,
			body: { user: { name: "Robinson Crusoe" } },
			headers: { "set-cookie": "fictional=1" },
		}
	})
	return { server, received }
}

const credentials = { email: "robinson@example.com", password: "fictional" }

describe("contractRoute", () => {
	it("serves the operation at the address of the contract", async () => {
		const { server, received } = createSignInServer()

		const response = await server.inject({
			method: "POST",
			url: "/session",
			payload: credentials,
		})

		expect(response.statusCode).toBe(200)
		expect(response.json()).toEqual({ user: { name: "Robinson Crusoe" } })
		expect(response.headers["set-cookie"]).toBe("fictional=1")
		expect(received).toEqual([credentials])
	})

	it.each([
		["a missing field", { email: "robinson@example.com" }],
		["a field too many", { ...credentials, role: "admin" }],
		["a field of the wrong type", { ...credentials, password: 12345678 }],
		["no body", undefined],
	])("refuses %s, and never calls the route", async (_case, payload) => {
		const { server, received } = createSignInServer()

		const response = await server.inject({
			method: "POST",
			url: "/session",
			...(payload && { payload }),
		})

		expect(response.statusCode).toBe(400)
		expect(contractProblems("signIn", response)).toEqual([])
		expect(received).toEqual([])
	})

	it("refuses a form that is not JSON, as another site could send", async () => {
		const { server, received } = createSignInServer()

		const response = await server.inject({
			method: "POST",
			url: "/session",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			payload: "email=robinson@example.com&password=fictional",
		})

		expect(response.statusCode).toBe(400)
		expect(contractProblems("signIn", response)).toEqual([])
		expect(received).toEqual([])
	})

	it("sends no body when the contract has none", async () => {
		const server = createServer(nowhere)
		contractRoute(server, "signOut", () => ({ status: 204, body: undefined }))

		const response = await server.inject({ method: "DELETE", url: "/session" })

		expect(response.statusCode).toBe(204)
		expect(contractProblems("signOut", response)).toEqual([])
	})
})

describe("findOperation", () => {
	it("refuses an operation that is not in the contract", () => {
		expect(() => findOperation("signUp")).toThrow("signUp")
	})
})

// The tests of every route rely on this helper, so it must notice a wrong answer.
describe("contractProblems", () => {
	it.each([
		["a status", 418, { user: { name: "Robinson Crusoe" } }],
		["a missing field", 200, { user: {} }],
		["the error of another answer", 401, { error: "too-many-attempts" }],
	])(
		"notices %s that the contract does not have",
		async (_case, status, body) => {
			const server = createServer(nowhere)
			server.post("/session", (_request, reply) =>
				reply.code(status).send(body),
			)

			const response = await server.inject({ method: "POST", url: "/session" })

			expect(contractProblems("signIn", response)).not.toEqual([])
		},
	)

	it("notices a body where the contract has none", async () => {
		const server = createServer(nowhere)
		server.delete("/session", (_request, reply) =>
			// Fastify itself removes the body of a 204, so this one pretends.
			reply.code(200).send("something"),
		)
		const response = await server.inject({ method: "DELETE", url: "/session" })
		response.statusCode = 204

		expect(contractProblems("signOut", response)).not.toEqual([])
	})
})
