// What the site says about the stock. The stock itself stays in the back (plan 010, D11).
export type Availability =
	| { kind: "in-stock" }
	| { kind: "low-stock"; left: number }
	| { kind: "sold-out" }

export function availabilityOf(_stock: number): Availability {
	return { kind: "in-stock" }
}
