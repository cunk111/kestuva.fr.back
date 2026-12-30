import { Writable } from "node:stream"
import { describe, expect, it } from "vitest"
import { createServer } from "../../../../shared/http/create-server.ts"
import type { CurrentUser } from "../../application/current-user.ts"
import { inMemoryCurrentUser } from "../in-memory/in-memory-current-user.ts"
import { requireUser } from "./require-user.ts"

// No route is reserved to a User yet (plan 009, D15), so this one exists here only.
async function openTreasure(currentUser: CurrentUser) {
	const server = createServer(
		new Writable({ write: (_chunk, _encoding, done) => done() }),
	)
	const opened: string[] = []
	server.register(async (reserved) => {
		requireUser(reserved, () => currentUser)
		reserved.route({
			method: ["GET", "POST", "PUT", "PATCH", "DELETE"],
			url: "/treasure",
			handler: (request) => {
				opened.push(request.method)
				return { treasure: "gold" }
			},
		})
	})
	server.get("/beach", () => ({ sand: "white" }))
	await server.ready()
	return { server, opened }
}

const visitor = inMemoryCurrentUser(null)
const user = inMemoryCurrentUser({ id: "1", name: "Robinson Crusoe" })

describe("requireUser", () => {
	it.each(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"] as const)(
		"refuses a Visitor who asks with %s, before the route runs (AC4.3)",
		async (method) => {
			const { server, opened } = await openTreasure(visitor)

			const response = await server.inject({ method, url: "/treasure" })

			expect(response.statusCode).toBe(401)
			expect(opened).toEqual([])
		},
	)

	it("says why, and nothing about what is reserved", async () => {
		const { server } = await openTreasure(visitor)

		const response = await server.inject("/treasure")

		expect(response.json()).toEqual({ error: "not-signed-in" })
	})

	it("refuses a Visitor before reading what they send", async () => {
		const { server } = await openTreasure(visitor)

		const response = await server.inject({
			method: "POST",
			url: "/treasure",
			headers: { "content-type": "application/json" },
			payload: "{ not json",
		})

		expect(response.statusCode).toBe(401)
	})

	it("lets a User in", async () => {
		const { server } = await openTreasure(user)

		const response = await server.inject("/treasure")

		expect(response.json()).toEqual({ treasure: "gold" })
	})

	it("lets nobody in when it cannot tell who is there", async () => {
		const { server, opened } = await openTreasure({
			find: () => Promise.reject(new Error("the database is down")),
		})

		const response = await server.inject("/treasure")

		expect(response.statusCode).toBe(500)
		expect(opened).toEqual([])
	})

	it("changes nothing for the routes that are open to all", async () => {
		const { server } = await openTreasure(visitor)

		const response = await server.inject("/beach")

		expect(response.statusCode).toBe(200)
	})
})
