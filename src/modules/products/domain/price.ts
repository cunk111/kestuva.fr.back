// The real price is in euros. Doubloons are only shown beside it, for fun.
export type Price = Readonly<{ euroCents: number; doubloons: number }>

const EURO_CENTS_PER_DOUBLOON = 1000

export function priceOf(euroCents: number): Price {
	// Rounded to two decimals. Multiplied first, so that the rounding is done on an exact number.
	const doubloons =
		Math.round((euroCents * 100) / EURO_CENTS_PER_DOUBLOON) / 100
	return { euroCents, doubloons }
}
