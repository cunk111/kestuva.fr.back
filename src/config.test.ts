import { describe, expect, it } from "vitest"
import { readConfig } from "./config.ts"

const valid = {
	NODE_ENV: "development",
	HOST: "127.0.0.1",
	PORT: "4000",
	SITE_URL: "http://localhost:3000",
	DEMO_USER_EMAIL: "demo@example.com",
	DEMO_USER_PASSWORD: "fictional",
}

describe("readConfig", () => {
	it("reads the variables it knows, and ignores the others", () => {
		expect(readConfig({ ...valid, HOME: "/home/somebody" })).toEqual({
			environment: "development",
			host: "127.0.0.1",
			port: 4000,
			siteUrl: "http://localhost:3000",
			demoUser: { email: "demo@example.com", password: "fictional" },
		})
	})

	it("refuses a missing variable, and names it", () => {
		const { SITE_URL: _, ...incomplete } = valid

		expect(() => readConfig(incomplete)).toThrow("SITE_URL")
	})

	it("names every wrong variable at once, and never shows a value", () => {
		const read = () =>
			readConfig({ ...valid, PORT: "a-secret", SITE_URL: "another-secret" })

		expect(read).toThrow(/PORT[\s\S]*SITE_URL/)
		expect(read).not.toThrow("secret")
	})

	it.each(["0", "65536", "4000.5", ""])("refuses the port %j", (PORT) => {
		expect(() => readConfig({ ...valid, PORT })).toThrow("PORT")
	})

	it.each([
		["DEMO_USER_EMAIL", "without an @", "demo.example.com"],
		["DEMO_USER_PASSWORD", "too short", "7 chars"],
		["DEMO_USER_PASSWORD", "too long", "a".repeat(129)],
	])("refuses %s when it is %s", (name, _problem, value) => {
		expect(() => readConfig({ ...valid, [name]: value })).toThrow(name)
	})

	it("refuses a site without https in production", () => {
		const production = { ...valid, NODE_ENV: "production" }

		expect(() => readConfig(production)).toThrow("SITE_URL")
		expect(
			readConfig({ ...production, SITE_URL: "https://kestuva.fr" }).siteUrl,
		).toBe("https://kestuva.fr")
	})
})
