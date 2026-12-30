import { describe, expect, it } from "vitest"
import { type ProductDraft, readProduct } from "./product.ts"

const en = {
	name: "Spare hook",
	description: "For the day you lose the first one.",
	pictureDescription: "A steel hook on a leather cuff",
}
const hook: ProductDraft = {
	id: "spare-hook",
	euroCents: 2500,
	stock: 3,
	texts: { en },
}

const errorsOf = (change: Partial<ProductDraft>) => {
	const result = readProduct({ ...hook, ...change })
	return result.ok ? [] : result.error
}

describe("a Product", () => {
	it("is accepted when everything is right", () => {
		expect(readProduct(hook)).toEqual({ ok: true, value: hook })
	})

	it.each(["hook", "spare-hook", "hook-2", "a".repeat(60)])(
		"can have the identifier %s, which is a part of its address (AC3.2)",
		(id) => {
			expect(errorsOf({ id })).toEqual([])
		},
	)

	it.each([
		"",
		"Spare-hook",
		"spare hook",
		"-hook",
		"hook-",
		"spare--hook",
		"crochet-à-main",
		"hook/2",
		"a".repeat(61),
	])("cannot have the identifier %j", (id) => {
		expect(errorsOf({ id })).toEqual([{ kind: "wrong-id" }])
	})

	it("costs at least one cent, and a whole number of them", () => {
		expect(errorsOf({ euroCents: 1 })).toEqual([])
		for (const euroCents of [0, -100, 19.99, Number.NaN]) {
			expect(errorsOf({ euroCents }), String(euroCents)).toEqual([
				{ kind: "wrong-price" },
			])
		}
	})

	it("can be sold out, but never has less than none", () => {
		expect(errorsOf({ stock: 0 })).toEqual([])
		for (const stock of [-1, 1.5, Number.NaN]) {
			expect(errorsOf({ stock }), String(stock)).toEqual([
				{ kind: "wrong-stock" },
			])
		}
	})

	it("has its texts in every language of the site (ADR 0009)", () => {
		expect(errorsOf({ texts: {} })).toEqual([
			{ kind: "missing-language", language: "en" },
		])
	})

	it("loses the spaces around its texts", () => {
		const spaced = { ...en, name: "  Spare hook " }

		expect(readProduct({ ...hook, texts: { en: spaced } })).toEqual({
			ok: true,
			value: hook,
		})
	})

	it.each(["name", "description", "pictureDescription"] as const)(
		"cannot have an empty %s",
		(text) => {
			expect(errorsOf({ texts: { en: { ...en, [text]: " " } } })).toEqual([
				{ kind: "empty-text", language: "en", text },
			])
		},
	)

	// The contract has the same limits, and counts an emoji as one character.
	it.each([
		["name", 80],
		["description", 500],
		["pictureDescription", 200],
	] as const)("has a %s of %i characters at most", (text, maxLength) => {
		const texts = (length: number) => ({
			en: { ...en, [text]: "🦜".repeat(length) },
		})

		expect(errorsOf({ texts: texts(maxLength) })).toEqual([])
		expect(errorsOf({ texts: texts(maxLength + 1) })).toEqual([
			{ kind: "text-too-long", language: "en", text, maxLength },
		])
	})

	it("shows all its mistakes at once", () => {
		expect(
			errorsOf({ id: "?", euroCents: 0, stock: -1, texts: {} }).map(
				({ kind }) => kind,
			),
		).toEqual(["wrong-id", "wrong-price", "wrong-stock", "missing-language"])
	})
})
