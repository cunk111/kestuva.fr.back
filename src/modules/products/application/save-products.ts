import type { Result } from "../../../shared/domain/result.ts"
import { failure, success } from "../../../shared/domain/result.ts"
import {
	type Product,
	type ProductDraft,
	type ProductError,
	readProduct,
} from "../domain/product.ts"
import type { ProductShelf } from "./product-shelf.ts"

export type WrongProduct = Readonly<{
	// Its place in the list, from 1: a wrong identifier would not be enough to find it.
	number: number
	id: string
	errors: readonly (ProductError | { kind: "repeated-id" })[]
}>

// Makes these the Products of the Shop, or changes nothing if one is wrong (plan 010, D8). Gives how many
// there are now.
export async function saveProducts(
	shelf: ProductShelf,
	drafts: readonly ProductDraft[],
): Promise<Result<number, readonly WrongProduct[]>> {
	const products: Product[] = []
	const wrong: WrongProduct[] = []
	const ids = new Set<string>()
	for (const [index, draft] of drafts.entries()) {
		const product = readProduct(draft)
		const errors: WrongProduct["errors"] = [
			...(product.ok ? [] : product.error),
			...(ids.has(draft.id) ? [{ kind: "repeated-id" } as const] : []),
		]
		ids.add(draft.id)
		if (product.ok) {
			products.push(product.value)
		}
		if (errors.length > 0) {
			wrong.push({ number: index + 1, id: draft.id, errors })
		}
	}
	if (wrong.length > 0) {
		return failure(wrong)
	}
	await shelf.save(products)
	return success(products.length)
}
