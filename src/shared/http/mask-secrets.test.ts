import { DrizzleQueryError } from "drizzle-orm/errors"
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

	it("hides the values of a query that failed, and keeps the query", () => {
		const cause = Object.assign(new Error("duplicate key value"), {
			detail: "Key (token)=(abc123) already exists.",
		})
		const error = new DrizzleQueryError(
			'select * from "users" where "email" = $1',
			["robinson@localhost\non two lines", "abc123"],
			cause,
		)
		const { message, stack, query, params } = error
		const { detail } = cause

		const masked = mask({
			err: { message, stack, query, params, cause: { detail } },
		})

		expect(JSON.stringify(masked)).not.toMatch(/robinson|two lines|abc123/)
		expect(masked.err.message).toBe(
			'Failed query: select * from "users" where "email" = $1\nparams: [hidden]',
		)
		expect(masked.err.stack).toContain("mask-secrets.test.ts")
	})

	it("changes nothing else", () => {
		const line = { level: 30, msg: "ready", ok: true, nothing: null }

		expect(mask(line)).toEqual(line)
	})

	it("hides the values of a query in a text that is not JSON", () => {
		const { message } = new DrizzleQueryError("select $1", ["abc123"])

		expect(maskSecrets(message)).toBe(
			"Failed query: select $1\nparams: [hidden]",
		)
	})

	it("hides the emails of a line that is not JSON", () => {
		expect(maskSecrets("crash for demo@example.com\n")).toBe(
			"crash for [hidden]\n",
		)
	})
})
