// The real price is in euros. Doubloons are only shown beside it, for fun.
export type Price = Readonly<{ euroCents: number; doubloons: number }>

export function priceOf(euroCents: number): Price {
	return { euroCents, doubloons: 0 }
}
