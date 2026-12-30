import type { Product } from "../../domain/product.ts"

export const SPARE_HOOK: Product = {
	id: "spare-hook",
	euroCents: 2500,
	stock: 12,
	texts: {
		en: {
			name: "Spare hook",
			description: "For the day you lose the first one.",
			pictureDescription: "A steel hook on a leather cuff",
		},
	},
}

export const EMPTY_CHEST: Product = {
	id: "empty-treasure-chest",
	euroCents: 14_990,
	stock: 0,
	texts: {
		en: {
			name: "Empty treasure chest",
			description: "The treasure is up to you.",
			pictureDescription: "An open wooden chest with nothing in it",
		},
	},
}
