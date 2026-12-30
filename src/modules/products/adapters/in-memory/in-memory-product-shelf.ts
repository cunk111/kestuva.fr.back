import type { ProductShelf } from "../../application/product-shelf.ts"
import type { Product } from "../../domain/product.ts"

export function inMemoryProductShelf(
	_products: readonly Product[],
): ProductShelf {
	return { list: async () => [], find: async () => null }
}
