import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { startPostgres } from "../../../../shared/database/testing/start-postgres.ts"
import { LANGUAGES, type Product } from "../../domain/product.ts"
import { describeProductShelf } from "../testing/describe-product-shelf.ts"
import { EMPTY_CHEST, SPARE_HOOK } from "../testing/products.ts"
import { drizzleProductShelf } from "./drizzle-product-shelf.ts"
import { products, productTexts } from "./tables.ts"

let postgres: Awaited<ReturnType<typeof startPostgres>>
// The first time, the image is downloaded.
beforeAll(async () => {
	postgres = await startPostgres()
}, 120_000)
afterAll(() => postgres?.stop())

const hook = {
	id: SPARE_HOOK.id,
	position: 0,
	euroCents: SPARE_HOOK.euroCents,
	stock: SPARE_HOOK.stock,
}
const hookTexts = {
	productId: SPARE_HOOK.id,
	language: "en",
	...SPARE_HOOK.texts.en,
}

async function fillShelf(all: readonly Product[]) {
	const { database } = postgres
	// Their texts go with them.
	await database.delete(products)
	// The last one first, so that only the position can give the order.
	for (const [position, product] of [...all.entries()].reverse()) {
		const { id, euroCents, stock, texts } = product
		await database.insert(products).values({ id, position, euroCents, stock })
		await database.insert(productTexts).values(
			LANGUAGES.map((language) => ({
				productId: id,
				language,
				...texts[language],
			})),
		)
	}
	return drizzleProductShelf(database)
}

describe("drizzleProductShelf", () => {
	describeProductShelf("on PostgreSQL", fillShelf)

	beforeEach(() => postgres.database.delete(products))

	it("leaves out a language that the site does not have", async () => {
		const shelf = await fillShelf([SPARE_HOOK])
		await postgres.database
			.insert(productTexts)
			.values({ ...hookTexts, language: "eo" })

		expect(await shelf.list()).toEqual([SPARE_HOOK])
	})

	it("changes nothing when it cannot save everything (plan 010, D8)", async () => {
		const shelf = await fillShelf([SPARE_HOOK])
		const saving = shelf
			.save([
				{ ...SPARE_HOOK, euroCents: 3000 },
				// The database refuses this price.
				{ ...EMPTY_CHEST, euroCents: 0 },
			])
			.then(() => "saved")

		await expect(saving).rejects.toThrow()
		expect(await shelf.list()).toEqual([SPARE_HOOK])
	})

	it("says which Product has no text, rather than hiding it", async () => {
		await postgres.database.insert(products).values(hook)
		const shelf = drizzleProductShelf(postgres.database)

		await expect(shelf.list()).rejects.toThrow("spare-hook")
		await expect(shelf.find("spare-hook")).rejects.toThrow("spare-hook")
	})
})

describe("the tables of the Products", () => {
	beforeEach(() => postgres.database.delete(products))

	it.each([
		{ what: "a negative stock", wrong: { stock: -1 }, rule: "products_stock" },
		{
			what: "a price of zero",
			wrong: { euroCents: 0 },
			rule: "products_price",
		},
	])("refuse $what", async ({ wrong, rule }) => {
		const saving = postgres.database
			.insert(products)
			.values({ ...hook, ...wrong })
			.then(() => "saved")

		await expect(saving).rejects.toMatchObject({ cause: { constraint: rule } })
	})

	it("accept a stock of zero and a price of one cent", async () => {
		const limit = { ...hook, stock: 0, euroCents: 1 }

		await postgres.database.insert(products).values(limit)

		expect(await postgres.database.select().from(products)).toEqual([limit])
	})
})
