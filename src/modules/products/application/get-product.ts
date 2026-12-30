import type { Result } from "../../../shared/domain/result.ts"
import { failure, success } from "../../../shared/domain/result.ts"
import type { Language } from "../domain/product.ts"
import type { ProductShelf } from "./product-shelf.ts"
import { type ProductDetails, summarize } from "./product-view.ts"

export type UnknownProduct = { kind: "unknown-product" }

export async function getProduct(
	shelf: ProductShelf,
	id: string,
	language: Language,
): Promise<Result<ProductDetails, UnknownProduct>> {
	const product = await shelf.find(id)
	if (product === null) {
		return failure({ kind: "unknown-product" })
	}
	return success({
		...summarize(product, language),
		description: product.texts[language].description,
	})
}
