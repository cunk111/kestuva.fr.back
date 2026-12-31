import { describe, expect, it } from "vitest"
import { inMemoryProductShelf } from "../adapters/in-memory/in-memory-product-shelf.ts"
import { EMPTY_CHEST, SPARE_HOOK } from "../adapters/testing/products.ts"
import { saveProducts } from "./save-products.ts"

describe("saveProducts", () => {
	it("changes the price of a Product and keeps its stock, which has gone down (plan 010, D7)", async () => {
		const shelf = inMemoryProductShelf([{ ...SPARE_HOOK, stock: 3 }])

		const result = await saveProducts(shelf, [
			{ ...SPARE_HOOK, euroCents: 3000 },
		])

		expect(result).toEqual({ ok: true, value: 1 })
		expect(await shelf.list()).toEqual([
			{ ...SPARE_HOOK, euroCents: 3000, stock: 3 },
		])
	})

	it("tidies the texts", async () => {
		const shelf = inMemoryProductShelf([])
		const { en } = SPARE_HOOK.texts

		await saveProducts(shelf, [
			{ ...SPARE_HOOK, texts: { en: { ...en, name: ` ${en.name} ` } } },
		])

		expect(await shelf.list()).toEqual([SPARE_HOOK])
	})

	it("saves nothing when a Product is wrong, and says everything that is (plan 010, D8)", async () => {
		const shelf = inMemoryProductShelf([SPARE_HOOK])

		const result = await saveProducts(shelf, [
			EMPTY_CHEST,
			{ ...SPARE_HOOK, euroCents: 0, stock: -1 },
			{ ...SPARE_HOOK, id: "Parrot" },
		])

		expect(result).toEqual({
			ok: false,
			error: [
				{
					number: 2,
					id: "spare-hook",
					errors: [{ kind: "wrong-price" }, { kind: "wrong-stock" }],
				},
				{ number: 3, id: "Parrot", errors: [{ kind: "wrong-id" }] },
			],
		})
		expect(await shelf.list()).toEqual([SPARE_HOOK])
	})

	it("refuses the second of two Products with the same identifier", async () => {
		const shelf = inMemoryProductShelf([])

		const result = await saveProducts(shelf, [SPARE_HOOK, SPARE_HOOK])

		expect(result).toEqual({
			ok: false,
			error: [
				{ number: 2, id: "spare-hook", errors: [{ kind: "repeated-id" }] },
			],
		})
		expect(await shelf.list()).toEqual([])
	})
})
