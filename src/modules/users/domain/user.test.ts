import { describe, expect, it } from "vitest"
import { readUserName } from "./user.ts"

describe("the name of a User", () => {
	it.each(["", "   ", "\t\n"])("cannot be empty: %j", (name) => {
		expect(readUserName(name)).toEqual({
			ok: false,
			error: { kind: "empty-name" },
		})
	})

	it("loses the spaces around it, and keeps those inside", () => {
		expect(readUserName("  Robinson Crusoe ")).toEqual({
			ok: true,
			value: "Robinson Crusoe",
		})
	})

	it("has 50 characters at most", () => {
		expect(readUserName("a".repeat(50)).ok).toBe(true)
		expect(readUserName("a".repeat(51))).toEqual({
			ok: false,
			error: { kind: "name-too-long", maxLength: 50 },
		})
	})

	// The contract counts characters, and JavaScript counts an emoji as two.
	it("counts an emoji as one character", () => {
		expect(readUserName("🏝".repeat(50)).ok).toBe(true)
	})
})
