import { describe, expect, it } from "vitest"
import { inMemoryProductShelf } from "../adapters/in-memory/in-memory-product-shelf.ts"
import { EMPTY_CHEST, SPARE_HOOK } from "../adapters/testing/products.ts"
import { listProducts } from "./list-products.ts"

describe("listProducts", () => {
	it("gives what the Catalogue shows of each Product, even sold out, and not the exact stock (AC2.1, AC4.1)", async () => {
		const shelf = inMemoryProductShelf([SPARE_HOOK, EMPTY_CHEST])

		expect(await listProducts(shelf, "en")).toEqual([
			{
				id: "spare-hook",
				name: "Spare hook",
				pictureDescription: "A steel hook on a leather cuff",
				price: { euroCents: 2500, doubloons: 2.5 },
				availability: { kind: "in-stock" },
			},
			{
				id: "empty-treasure-chest",
				name: "Empty treasure chest",
				pictureDescription: "An open wooden chest with nothing in it",
				price: { euroCents: 14_990, doubloons: 14.99 },
				availability: { kind: "sold-out" },
			},
		])
	})
})
