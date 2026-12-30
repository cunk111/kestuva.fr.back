import { describe, expect, it } from "vitest"
import { availabilityOf } from "./availability.ts"

describe("the availability of a Product", () => {
	it.each([6, 7, 1000])(
		"is in stock with %i left, without the number",
		(stock) => {
			expect(availabilityOf(stock)).toEqual({ kind: "in-stock" })
		},
	)

	it.each([5, 4, 1])("is a low stock with %i left (AC4.2)", (stock) => {
		expect(availabilityOf(stock)).toEqual({ kind: "low-stock", left: stock })
	})

	it("is sold out with none left (AC4.1)", () => {
		expect(availabilityOf(0)).toEqual({ kind: "sold-out" })
	})
})
