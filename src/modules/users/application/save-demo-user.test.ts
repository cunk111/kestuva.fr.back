import { describe, expect, it } from "vitest"
import { inMemoryUserRegistry } from "../adapters/in-memory/in-memory-user-registry.ts"
import { saveDemoUser } from "./save-demo-user.ts"

const registration = {
	name: " Robinson Crusoe ",
	email: "robinson@example.com",
	password: "a fictional password",
}

describe("saveDemoUser", () => {
	it("saves the Demo User, with a tidy name", async () => {
		const result = await saveDemoUser(inMemoryUserRegistry(), registration)

		expect(result).toEqual({
			ok: true,
			value: { id: expect.any(String), name: "Robinson Crusoe" },
		})
	})

	it("saves nothing when the name is refused", async () => {
		const saved: unknown[] = []
		const registry = {
			save: async () => {
				saved.push("something")
				return { id: "1", name: "" }
			},
		}

		const result = await saveDemoUser(registry, { ...registration, name: " " })

		expect(result).toEqual({ ok: false, error: { kind: "empty-name" } })
		expect(saved).toEqual([])
	})
})
