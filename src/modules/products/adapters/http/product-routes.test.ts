import { Writable } from "node:stream"
import { describe, expect, it } from "vitest"
import { createServer } from "../../../../shared/http/create-server.ts"
import { contractProblems } from "../../../../shared/http/testing/contract-problems.ts"
import type { Product } from "../../domain/product.ts"
import { inMemoryProductShelf } from "../in-memory/in-memory-product-shelf.ts"
import { EMPTY_CHEST, SPARE_HOOK } from "../testing/products.ts"
import { serveProducts } from "./product-routes.ts"

function openShop(products: readonly Product[] = [SPARE_HOOK, EMPTY_CHEST]) {
	const server = createServer(
		new Writable({ write: (_chunk, _encoding, done) => done() }),
	)
	serveProducts(server, inMemoryProductShelf(products))
	return server
}

const HOOK_IN_THE_CATALOGUE = {
	id: "spare-hook",
	name: "Spare hook",
	pictureDescription: "A steel hook on a leather cuff",
	price: { euroCents: 2500, doubloons: 2.5 },
	availability: { kind: "in-stock" },
}

describe("GET /products", () => {
	it("gives the Products in their order, sold out or not (AC2.1, AC4.1)", async () => {
		const response = await openShop().inject("/products?language=en")

		expect(response.statusCode).toBe(200)
		expect(response.json()).toEqual({
			products: [
				HOOK_IN_THE_CATALOGUE,
				{
					id: "empty-treasure-chest",
					name: "Empty treasure chest",
					pictureDescription: "An open wooden chest with nothing in it",
					price: { euroCents: 14_990, doubloons: 14.99 },
					availability: { kind: "sold-out" },
				},
			],
		})
		expect(contractProblems("listProducts", response)).toEqual([])
	})

	it("gives an empty Catalogue when there is no Product", async () => {
		const response = await openShop([]).inject("/products?language=en")

		expect(response.statusCode).toBe(200)
		expect(response.json()).toEqual({ products: [] })
		expect(contractProblems("listProducts", response)).toEqual([])
	})
})

describe("GET /products/{productId}", () => {
	it("gives the Product with its description (AC3.1)", async () => {
		const response = await openShop().inject("/products/spare-hook?language=en")

		expect(response.statusCode).toBe(200)
		expect(response.json()).toEqual({
			product: {
				...HOOK_IN_THE_CATALOGUE,
				description: "For the day you lose the first one.",
			},
		})
		expect(contractProblems("getProduct", response)).toEqual([])
	})

	it("says how many are left when there are few (AC4.2)", async () => {
		const shop = openShop([{ ...SPARE_HOOK, stock: 3 }])

		const response = await shop.inject("/products/spare-hook?language=en")

		expect(response.json()).toMatchObject({
			product: { availability: { kind: "low-stock", left: 3 } },
		})
		expect(contractProblems("getProduct", response)).toEqual([])
	})

	it("says that no Product has this identifier (AC3.3)", async () => {
		const response = await openShop().inject("/products/kraken?language=en")

		expect(response.statusCode).toBe(404)
		expect(response.json()).toEqual({ error: "unknown-product" })
		expect(contractProblems("getProduct", response)).toEqual([])
	})
})
