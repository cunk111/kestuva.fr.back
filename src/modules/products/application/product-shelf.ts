import type { Product } from "../domain/product.ts"

// Where the Products are kept.
export type ProductShelf = {
	// All of them, always in the same order.
	list(): Promise<readonly Product[]>
	find(id: string): Promise<Product | null>
	// Makes these the only Products, in this order, or changes nothing if it fails. A Product that is
	// already there keeps its stock: what was sold must not come back (plan 010, D7, D8).
	save(products: readonly Product[]): Promise<void>
}
