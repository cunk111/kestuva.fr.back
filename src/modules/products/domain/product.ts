import type { Result } from "../../../shared/domain/result.ts"
import { success } from "../../../shared/domain/result.ts"

// The languages of the site. The day one is added, every Product needs its texts in it (ADR 0009).
export const LANGUAGES = ["en"] as const
export type Language = (typeof LANGUAGES)[number]

export type ProductTexts = Readonly<{
	name: string
	description: string
	// What a screen reader says instead of the picture.
	pictureDescription: string
}>

export type Product = Readonly<{
	// Readable, because it is a part of the address of the Product. It never changes (plan 010, D9).
	id: string
	euroCents: number
	stock: number
	texts: Readonly<Record<Language, ProductTexts>>
}>

// A Product as somebody wrote it, before it is checked.
export type ProductDraft = Readonly<
	Omit<Product, "texts"> & {
		texts: Readonly<Partial<Record<Language, ProductTexts>>>
	}
>

export type ProductError =
	| { kind: "wrong-id" }
	| { kind: "wrong-price" }
	| { kind: "wrong-stock" }
	| { kind: "missing-language"; language: Language }
	| { kind: "empty-text"; language: Language; text: keyof ProductTexts }
	| {
			kind: "text-too-long"
			language: Language
			text: keyof ProductTexts
			maxLength: number
	  }

export function readProduct(
	draft: ProductDraft,
): Result<Product, readonly ProductError[]> {
	return success({ ...draft, texts: { en: draft.texts.en ?? NO_TEXTS } })
}

const NO_TEXTS: ProductTexts = {
	name: "",
	description: "",
	pictureDescription: "",
}
