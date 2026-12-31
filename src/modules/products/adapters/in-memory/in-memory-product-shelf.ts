import type { ProductShelf } from "../../application/product-shelf.ts"
import type { Product } from "../../domain/product.ts"

export function inMemoryProductShelf(
	initial: readonly Product[],
): ProductShelf {
	let products = initial
	const find = (id: string) => products.find((product) => product.id === id)
	return {
		list: async () => products,
		find: async (id) => find(id) ?? null,
		save: async (saved) => {
			products = saved.map((product) => ({
				...product,
				stock: find(product.id)?.stock ?? product.stock,
			}))
		},
	}
}
