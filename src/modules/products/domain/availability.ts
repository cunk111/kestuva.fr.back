// What the site says about the stock. The stock itself stays in the back (plan 010, D11).
export type Availability =
	| { kind: "in-stock" }
	| { kind: "low-stock"; left: number }
	| { kind: "sold-out" }

// From this number down, the site says how many are left (AC4.2).
const LOW_STOCK = 5

export function availabilityOf(stock: number): Availability {
	if (stock === 0) {
		return { kind: "sold-out" }
	}
	return stock <= LOW_STOCK
		? { kind: "low-stock", left: stock }
		: { kind: "in-stock" }
}
