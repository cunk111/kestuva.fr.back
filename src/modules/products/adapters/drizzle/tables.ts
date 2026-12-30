import { sql } from "drizzle-orm"
import { check, integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core"

// After a change here, "pnpm database:generate" writes the migration.

// The domain checks the price and the stock first. These rules hold for whatever else writes here one day,
// such as two Orders for the last item at the same moment.
export const products = pgTable(
	"products",
	{
		id: text("id").primaryKey(),
		// Its place in the Catalogue (plan 010, D12).
		position: integer("position").notNull(),
		euroCents: integer("euro_cents").notNull(),
		stock: integer("stock").notNull(),
	},
	(table) => [
		check("products_price", sql`${table.euroCents} > 0`),
		check("products_stock", sql`${table.stock} >= 0`),
	],
)

// One row for each language (ADR 0009).
export const productTexts = pgTable(
	"product_texts",
	{
		productId: text("product_id")
			.notNull()
			.references(() => products.id, { onDelete: "cascade" }),
		language: text("language").notNull(),
		name: text("name").notNull(),
		description: text("description").notNull(),
		pictureDescription: text("picture_description").notNull(),
	},
	(table) => [primaryKey({ columns: [table.productId, table.language] })],
)
