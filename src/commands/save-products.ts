import { drizzleProductShelf } from "../modules/products/adapters/drizzle/drizzle-product-shelf.ts"
import { readProductFile } from "../modules/products/adapters/json-file/read-product-file.ts"
import {
	saveProducts,
	type WrongProduct,
} from "../modules/products/application/save-products.ts"
import { runCommand } from "./run-command.ts"

// The same place from src/ and from dist/.
const PRODUCTS_OF_THE_SITE = new URL(
	"../../content/products.json",
	import.meta.url,
)

function sayError({ kind, ...where }: WrongProduct["errors"][number]) {
	const details = Object.values(where).join(", ")
	return details === "" ? kind : `${kind} (${details})`
}

const sayWrong = ({ number, id, errors }: WrongProduct) =>
	`- number ${number}, "${id}": ${errors.map(sayError).join(", ")}`

// Puts the Products of content/products.json in the database (plan 010, D6). The tests give another file.
await runCommand(async (database) => {
	const drafts = await readProductFile(process.argv[2] ?? PRODUCTS_OF_THE_SITE)
	const saved = await saveProducts(drizzleProductShelf(database), drafts)
	if (!saved.ok) {
		throw new Error(
			`Nothing was saved, some Products are wrong:\n${saved.error.map(sayWrong).join("\n")}`,
		)
	}
	console.log(`The Shop has ${saved.value} Products.`)
})
