import type { Language } from "../domain/product.ts"
import type { ProductShelf } from "./product-shelf.ts"
import type { ProductSummary } from "./product-view.ts"

export async function listProducts(
	_shelf: ProductShelf,
	_language: Language,
): Promise<readonly ProductSummary[]> {
	return []
}
