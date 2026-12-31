import type { FastifyInstance } from "fastify"
import { contractRoute } from "../../../../shared/http/contract-route.ts"
import { getProduct } from "../../application/get-product.ts"
import { listProducts } from "../../application/list-products.ts"
import type { ProductShelf } from "../../application/product-shelf.ts"

export function serveProducts(
	server: FastifyInstance,
	shelf: ProductShelf,
): void {
	contractRoute(server, "listProducts", async ({ query }) => ({
		status: 200,
		body: { products: [...(await listProducts(shelf, query.language))] },
	}))

	contractRoute(server, "getProduct", async ({ path, query }) => {
		const result = await getProduct(shelf, path.productId, query.language)
		return result.ok
			? { status: 200, body: { product: result.value } }
			: { status: 404, body: { error: result.error.kind } }
	})
}
