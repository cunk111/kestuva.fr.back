import { describe, expect, it } from "vitest"
import type { ProductShelf } from "../../application/product-shelf.ts"
import type { Product } from "../../domain/product.ts"
import { EMPTY_CHEST, SPARE_HOOK } from "./products.ts"

// What every ProductShelf must do, whatever it is made of (T4 of the constitution).
export function describeProductShelf(
	kind: string,
	createShelf: (
		products: readonly Product[],
	) => ProductShelf | Promise<ProductShelf>,
) {
	describe(`ProductShelf, ${kind}`, () => {
		it("gives all the Products, in the order they were put in (AC2.2)", async () => {
			const shelf = await createShelf([SPARE_HOOK, EMPTY_CHEST])
			expect(await shelf.list()).toEqual([SPARE_HOOK, EMPTY_CHEST])

			// Read after the first one: on a real database, they are the same shelf, filled again.
			const otherWay = await createShelf([EMPTY_CHEST, SPARE_HOOK])
			expect(await otherWay.list()).toEqual([EMPTY_CHEST, SPARE_HOOK])
		})

		it("can be empty", async () => {
			const shelf = await createShelf([])

			expect(await shelf.list()).toEqual([])
		})

		it("finds a Product by its identifier", async () => {
			const shelf = await createShelf([SPARE_HOOK, EMPTY_CHEST])

			expect(await shelf.find("empty-treasure-chest")).toEqual(EMPTY_CHEST)
		})

		it("gives null when no Product has this identifier", async () => {
			const shelf = await createShelf([SPARE_HOOK])

			expect(await shelf.find("hook")).toBeNull()
		})
	})
}
