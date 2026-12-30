import type { Result } from "../../../shared/domain/result.ts"
import { failure } from "../../../shared/domain/result.ts"
import type { Language } from "../domain/product.ts"
import type { ProductShelf } from "./product-shelf.ts"
import type { ProductDetails } from "./product-view.ts"

export type UnknownProduct = { kind: "unknown-product" }

export async function getProduct(
	_shelf: ProductShelf,
	_id: string,
	_language: Language,
): Promise<Result<ProductDetails, UnknownProduct>> {
	return failure({ kind: "unknown-product" })
}
