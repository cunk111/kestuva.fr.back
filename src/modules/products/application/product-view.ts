import { type Availability, availabilityOf } from "../domain/availability.ts"
import { type Price, priceOf } from "../domain/price.ts"
import type { Language, Product } from "../domain/product.ts"

// A Product as the Catalogue shows it, in one language.
export type ProductSummary = Readonly<{
	id: string
	name: string
	pictureDescription: string
	price: Price
	availability: Availability
}>

// The same on its own page.
export type ProductDetails = ProductSummary & Readonly<{ description: string }>

export function summarize(
	product: Product,
	language: Language,
): ProductSummary {
	const { name, pictureDescription } = product.texts[language]
	return {
		id: product.id,
		name,
		pictureDescription,
		price: priceOf(product.euroCents),
		availability: availabilityOf(product.stock),
	}
}
