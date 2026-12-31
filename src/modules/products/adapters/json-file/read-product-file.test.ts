import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { saveProducts } from "../../application/save-products.ts"
import { inMemoryProductShelf } from "../in-memory/in-memory-product-shelf.ts"
import { SPARE_HOOK } from "../testing/products.ts"
import { readProductFile } from "./read-product-file.ts"

const PRODUCTS_OF_THE_SITE = new URL(
	"../../../../../content/products.json",
	import.meta.url,
)

describe("readProductFile", () => {
	let folder = ""
	beforeAll(async () => {
		folder = await mkdtemp(join(tmpdir(), "products-"))
	})
	afterAll(() => rm(folder, { recursive: true }))

	async function read(content: string) {
		const file = join(folder, "products.json")
		await writeFile(file, content)
		return readProductFile(file)
	}

	it("gives the Products as they are written", async () => {
		expect(await read(JSON.stringify([SPARE_HOOK]))).toEqual([SPARE_HOOK])
	})

	it("leaves a missing language to the domain, which says it", async () => {
		const draft = { ...SPARE_HOOK, texts: {} }

		expect(await read(JSON.stringify([draft]))).toEqual([draft])
	})

	it("says everything that does not have the shape of a Product, and where", async () => {
		const { stock: _, ...withoutStock } = SPARE_HOOK
		const reading = read(
			JSON.stringify([
				{ ...withoutStock, euroCents: "25" },
				{ ...SPARE_HOOK, texts: { eng: SPARE_HOOK.texts.en } },
			]),
		)

		await expect(reading).rejects.toThrow(
			[
				"- /0 must have required property 'stock'",
				"- /0/euroCents must be number",
				"- /1/texts must NOT have additional properties: eng",
			].join("\n"),
		)
	})

	it("refuses a file that is not JSON", async () => {
		await expect(read("[,]")).rejects.toThrow("products.json")
	})
})

describe("The Products of the site", () => {
	it("are all right", async () => {
		const drafts = await readProductFile(PRODUCTS_OF_THE_SITE)

		const result = await saveProducts(inMemoryProductShelf([]), drafts)

		expect(drafts).not.toEqual([])
		expect(result).toEqual({ ok: true, value: drafts.length })
	})
})
