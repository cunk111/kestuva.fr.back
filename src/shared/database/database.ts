import { fileURLToPath } from "node:url"
import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg"

// The same place from src/ and from dist/.
const MIGRATIONS = fileURLToPath(
	new URL("../../../migrations", import.meta.url),
)

export type Database = ReturnType<typeof openDatabase>

// Connects at the first query. Whoever opens it closes it, with "$client.end()".
export function openDatabase(url: string) {
	return drizzle(new Pool({ connectionString: url }))
}

// Runs the migrations that this database has not had yet.
export function migrateDatabase(database: Database) {
	return migrate(database, { migrationsFolder: MIGRATIONS })
}
