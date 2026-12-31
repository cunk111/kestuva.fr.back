import type { ProductShelf } from "../../application/product-shelf.ts"
import type { Product } from "../../domain/product.ts"

export function inMemoryProductShelf(
	products: readonly Product[],
): ProductShelf {
	return {
		list: async () => products,
		find: async (id) => products.find((product) => product.id === id) ?? null,
		save: async () => {},
	}
}
