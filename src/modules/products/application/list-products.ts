import type { Language } from "../domain/product.ts"
import type { ProductShelf } from "./product-shelf.ts"
import { type ProductSummary, summarize } from "./product-view.ts"

export async function listProducts(
	shelf: ProductShelf,
	language: Language,
): Promise<readonly ProductSummary[]> {
	const products = await shelf.list()
	return products.map((product) => summarize(product, language))
}
