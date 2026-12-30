import { integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core"

// After a change here, "pnpm database:generate" writes the migration.

export const products = pgTable("products", {
	id: text("id").primaryKey(),
	// Its place in the Catalogue (plan 010, D12).
	position: integer("position").notNull(),
	euroCents: integer("euro_cents").notNull(),
	stock: integer("stock").notNull(),
})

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
