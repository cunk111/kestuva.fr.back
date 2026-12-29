import { describe, expect, it } from "vitest"
import { inMemoryCurrentUser } from "../adapters/in-memory/in-memory-current-user.ts"
import { getCurrentUser } from "./get-current-user.ts"

describe("getCurrentUser", () => {
	it("gives the User who is signed in", async () => {
		const user = { id: "1", name: "Robinson Crusoe" }

		expect(await getCurrentUser(inMemoryCurrentUser(user))).toEqual({
			ok: true,
			value: user,
		})
	})

	it("says that a Visitor is not signed in", async () => {
		expect(await getCurrentUser(inMemoryCurrentUser(null))).toEqual({
			ok: false,
			error: { kind: "not-signed-in" },
		})
	})
})
