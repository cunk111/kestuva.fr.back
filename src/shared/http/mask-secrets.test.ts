import { describe, expect, it } from "vitest"
import { maskSecrets } from "./mask-secrets.ts"

const mask = (line: unknown) => JSON.parse(maskSecrets(JSON.stringify(line)))

describe("maskSecrets", () => {
	it.each([
		"password",
		"Password",
		"token",
		"secret",
		"cookie",
		"set-cookie",
		"authorization",
	])("hides what is under %j, however deep", (key) => {
		expect(mask({ request: [{ [key]: ["hidden", "too"] }] })).toEqual({
			request: [{ [key]: "[hidden]" }],
		})
	})

	it("hides an email anywhere in a text, and keeps the rest", () => {
		expect(mask({ msg: "No User for demo.user+1@example.com." })).toEqual({
			msg: "No User for [hidden].",
		})
	})

	it("changes nothing else", () => {
		const line = { level: 30, msg: "ready", ok: true, nothing: null }

		expect(mask(line)).toEqual(line)
	})

	it("hides the emails of a line that is not JSON", () => {
		expect(maskSecrets("crash for demo@example.com\n")).toBe(
			"crash for [hidden]\n",
		)
	})
})
