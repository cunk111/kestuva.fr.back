import { describe, expect, it } from "vitest"
import { inMemoryProductShelf } from "../adapters/in-memory/in-memory-product-shelf.ts"
import { SPARE_HOOK } from "../adapters/testing/products.ts"
import { getProduct } from "./get-product.ts"

const shelf = inMemoryProductShelf([{ ...SPARE_HOOK, stock: 3 }])

describe("getProduct", () => {
	it("gives what the page of the Product shows, with how many are left when they are few (AC3.1, AC4.2)", async () => {
		expect(await getProduct(shelf, "spare-hook", "en")).toEqual({
			ok: true,
			value: {
				id: "spare-hook",
				name: "Spare hook",
				description: "For the day you lose the first one.",
				pictureDescription: "A steel hook on a leather cuff",
				price: { euroCents: 2500, doubloons: 2.5 },
				availability: { kind: "low-stock", left: 3 },
			},
		})
	})

	it("says that a Product does not exist (AC3.3)", async () => {
		expect(await getProduct(shelf, "golden-hook", "en")).toEqual({
			ok: false,
			error: { kind: "unknown-product" },
		})
	})
})
