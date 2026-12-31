import { asc, eq, notInArray } from "drizzle-orm"
import type { Database } from "../../../../shared/database/database.ts"
import type { ProductShelf } from "../../application/product-shelf.ts"
import {
	LANGUAGES,
	type Product,
	type ProductDraft,
	readProduct,
} from "../../domain/product.ts"
import { products, productTexts } from "./tables.ts"

// One row for each text of a Product, and one without text for a Product that has none.
type Row = {
	product: typeof products.$inferSelect
	texts: typeof productTexts.$inferSelect | null
}

const languageOf = ({ texts }: Row) =>
	LANGUAGES.find((language) => language === texts?.language)

function toDrafts(rows: readonly Row[]): readonly ProductDraft[] {
	const drafts = new Map<string, ProductDraft>()
	for (const row of rows) {
		const { id, euroCents, stock } = row.product
		const draft = drafts.get(id) ?? { id, euroCents, stock, texts: {} }
		const language = languageOf(row)
		if (language === undefined || row.texts === null) {
			drafts.set(id, draft)
			continue
		}
		const { name, description, pictureDescription } = row.texts
		drafts.set(id, {
			...draft,
			texts: {
				...draft.texts,
				[language]: { name, description, pictureDescription },
			},
		})
	}
	return [...drafts.values()]
}

// Only checked Products are saved, so a wrong one here is a fault to repair and not a case to handle (K6).
function toProduct(draft: ProductDraft): Product {
	const product = readProduct(draft)
	if (!product.ok) {
		throw new Error(
			`The Product "${draft.id}" is wrong in the database: ${JSON.stringify(product.error)}`,
		)
	}
	return product.value
}

export function drizzleProductShelf(database: Database): ProductShelf {
	const selectRows = () =>
		database
			.select({ product: products, texts: productTexts })
			.from(products)
			.leftJoin(productTexts, eq(productTexts.productId, products.id))

	return {
		async list() {
			// The identifier settles it between two Products with the same position.
			const rows = await selectRows().orderBy(
				asc(products.position),
				asc(products.id),
			)
			return toDrafts(rows).map(toProduct)
		},
		async find(id) {
			const [draft] = toDrafts(await selectRows().where(eq(products.id, id)))
			return draft === undefined ? null : toProduct(draft)
		},
		async save(saved) {
			await database.transaction(async (transaction) => {
				const ids = saved.map(({ id }) => id)
				await transaction.delete(products).where(notInArray(products.id, ids))
				// Written again below: a language that the site no longer has goes away too.
				await transaction.delete(productTexts)
				for (const [position, product] of saved.entries()) {
					const { id, euroCents, stock, texts } = product
					await transaction
						.insert(products)
						.values({ id, position, euroCents, stock })
						.onConflictDoUpdate({
							target: products.id,
							// Without the stock, which only the Shop changes from now on (plan 010, D7).
							set: { position, euroCents },
						})
					await transaction.insert(productTexts).values(
						LANGUAGES.map((language) => ({
							productId: id,
							language,
							...texts[language],
						})),
					)
				}
			})
		},
	}
}
