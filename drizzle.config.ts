import { defineConfig } from "drizzle-kit"

// Only to write the migrations: it never touches a database.
export default defineConfig({
	dialect: "postgresql",
	schema: "./src/modules/*/adapters/*/tables.ts",
	out: "./migrations",
})
