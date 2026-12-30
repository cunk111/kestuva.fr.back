import type { Result } from "../../../shared/domain/result.ts"
import { failure, success } from "../../../shared/domain/result.ts"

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

// The contract has the same limits, on the identifier and on the texts.
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/
const ID_MAX_LENGTH = 60
const TEXT_LIMITS = [
	{ text: "name", maxLength: 80 },
	{ text: "description", maxLength: 500 },
	{ text: "pictureDescription", maxLength: 200 },
] as const

const isPositiveInteger = (value: number) =>
	Number.isSafeInteger(value) && value > 0

const tidy = (texts: ProductTexts | undefined): ProductTexts => ({
	name: texts?.name.trim() ?? "",
	description: texts?.description.trim() ?? "",
	pictureDescription: texts?.pictureDescription.trim() ?? "",
})

function findTextErrors(
	language: Language,
	texts: ProductTexts,
): readonly ProductError[] {
	return TEXT_LIMITS.flatMap(({ text, maxLength }): ProductError[] => {
		// Spread, because "length" counts an emoji as two characters and the contract counts it as one.
		const length = [...texts[text]].length
		if (length === 0) {
			return [{ kind: "empty-text", language, text }]
		}
		return length > maxLength
			? [{ kind: "text-too-long", language, text, maxLength }]
			: []
	})
}

// Gives all the mistakes at once: whoever writes a Product corrects them in one go.
export function readProduct(
	draft: ProductDraft,
): Result<Product, readonly ProductError[]> {
	// Written out: a new language does not compile until it is here too.
	const texts = { en: tidy(draft.texts.en) }
	const errors: ProductError[] = []
	if (!ID.test(draft.id) || draft.id.length > ID_MAX_LENGTH) {
		errors.push({ kind: "wrong-id" })
	}
	if (!isPositiveInteger(draft.euroCents)) {
		errors.push({ kind: "wrong-price" })
	}
	if (draft.stock !== 0 && !isPositiveInteger(draft.stock)) {
		errors.push({ kind: "wrong-stock" })
	}
	for (const language of LANGUAGES) {
		if (draft.texts[language] === undefined) {
			errors.push({ kind: "missing-language", language })
		} else {
			errors.push(...findTextErrors(language, texts[language]))
		}
	}
	return errors.length > 0 ? failure(errors) : success({ ...draft, texts })
}
