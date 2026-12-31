import { readFile } from "node:fs/promises"
import { Ajv2020 } from "ajv/dist/2020.js"
import { LANGUAGES, type ProductDraft } from "../../domain/product.ts"

const text = { type: "string" }

// Only the shape: what makes a Product right is in the domain. A property that nobody reads is refused, so
// that a name typed wrong is noticed.
const areDrafts = new Ajv2020({ allErrors: true }).compile<
	readonly ProductDraft[]
>({
	type: "array",
	items: {
		type: "object",
		required: ["id", "euroCents", "stock", "texts"],
		additionalProperties: false,
		properties: {
			id: text,
			euroCents: { type: "number" },
			stock: { type: "number" },
			texts: {
				type: "object",
				additionalProperties: false,
				properties: Object.fromEntries(
					LANGUAGES.map((language) => [
						language,
						{
							type: "object",
							required: ["name", "description", "pictureDescription"],
							additionalProperties: false,
							properties: {
								name: text,
								description: text,
								pictureDescription: text,
							},
						},
					]),
				),
			},
		},
	},
})

function parse(file: string | URL, content: string): unknown {
	try {
		return JSON.parse(content)
	} catch (cause) {
		throw new Error(`${file} is not JSON`, { cause })
	}
}

// Throws rather than returning a Result: such a file is a mistake of whoever writes the site, never of a User
// or a Visitor.
export async function readProductFile(
	file: string | URL,
): Promise<readonly ProductDraft[]> {
	const drafts = parse(file, await readFile(file, "utf8"))
	if (!areDrafts(drafts)) {
		const problems = (areDrafts.errors ?? []).map(
			({ instancePath, message, params }) => {
				const extra = params.additionalProperty
				return `- ${instancePath} ${message}${extra ? `: ${extra}` : ""}`
			},
		)
		throw new Error(`Wrong shape in ${file}:\n${problems.join("\n")}`)
	}
	return drafts
}
