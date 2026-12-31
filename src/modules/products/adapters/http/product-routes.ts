import type { FastifyInstance } from "fastify"
import type { ProductShelf } from "../../application/product-shelf.ts"

export function serveProducts(
	_server: FastifyInstance,
	_shelf: ProductShelf,
): void {}
