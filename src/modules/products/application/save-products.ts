import type { Result } from "../../../shared/domain/result.ts"
import { success } from "../../../shared/domain/result.ts"
import type { ProductDraft, ProductError } from "../domain/product.ts"
import type { ProductShelf } from "./product-shelf.ts"

export type WrongProduct = Readonly<{
	// Its place in the list, from 1: a wrong identifier would not be enough to find it.
	number: number
	id: string
	errors: readonly (ProductError | { kind: "repeated-id" })[]
}>

// Gives how many Products there are now.
export async function saveProducts(
	_shelf: ProductShelf,
	_drafts: readonly ProductDraft[],
): Promise<Result<number, readonly WrongProduct[]>> {
	return success(0)
}
