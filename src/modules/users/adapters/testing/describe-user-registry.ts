import { describe, expect, it } from "vitest"
import type { UserRegistry } from "../../application/user-registry.ts"

const robinson = {
	name: "Robinson Crusoe",
	email: "robinson@example.com",
	password: "a fictional password",
}

// What every UserRegistry must do, whatever it is made of (T4 of the constitution).
export function describeUserRegistry(
	kind: string,
	createRegistry: () => UserRegistry | Promise<UserRegistry>,
) {
	describe(`UserRegistry, ${kind}`, () => {
		it("gives each User an identifier of their own", async () => {
			const registry = await createRegistry()

			const first = await registry.save(robinson)
			const second = await registry.save({
				...robinson,
				email: "friday@example.com",
			})

			expect(first.id).not.toBe("")
			expect(second.id).not.toBe(first.id)
		})

		it("keeps one User for each email, with the last name", async () => {
			const registry = await createRegistry()
			const { id } = await registry.save(robinson)

			// The same address for everybody, whatever its capitals.
			const again = await registry.save({
				...robinson,
				name: "Friday",
				email: "Robinson@Example.com",
			})

			expect(again).toEqual({ id, name: "Friday" })
		})
	})
}
