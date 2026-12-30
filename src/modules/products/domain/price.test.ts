import { describe, expect, it } from "vitest"
import { priceOf } from "./price.ts"

describe("a price", () => {
	it.each([
		{ euroCents: 1000, doubloons: 1 },
		{ euroCents: 2500, doubloons: 2.5 },
		{ euroCents: 1990, doubloons: 1.99 },
	])(
		"of $euroCents cents is $doubloons Doubloons, at 10 euros each",
		({ euroCents, doubloons }) => {
			expect(priceOf(euroCents)).toEqual({ euroCents, doubloons })
		},
	)

	it.each([
		{ euroCents: 1994, doubloons: 1.99 },
		{ euroCents: 1995, doubloons: 2 },
		{ euroCents: 1, doubloons: 0 },
	])(
		"of $euroCents cents is rounded to $doubloons Doubloons",
		({ euroCents, doubloons }) => {
			expect(priceOf(euroCents).doubloons).toBe(doubloons)
		},
	)
})
