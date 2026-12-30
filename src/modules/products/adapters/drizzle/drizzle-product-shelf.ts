import type { Database } from "../../../../shared/database/database.ts"
import type { ProductShelf } from "../../application/product-shelf.ts"

export function drizzleProductShelf(_database: Database): ProductShelf {
	return {
		list: async () => [],
		find: async () => null,
	}
}
