import type { Product } from "../domain/product.ts"

// Where the Products are kept.
export type ProductShelf = {
	// All of them, always in the same order.
	list(): Promise<readonly Product[]>
	find(id: string): Promise<Product | null>
}
