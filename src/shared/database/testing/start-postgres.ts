import { PostgreSqlContainer } from "@testcontainers/postgresql"
import { migrateDatabase, openDatabase } from "../database.ts"

// The same image as "pnpm database:start", in package.json.
const IMAGE = "docker.io/library/postgres:18.7-alpine"

// A real PostgreSQL in a container, with our tables (T3 of the constitution).
export async function startPostgres() {
	const container = await new PostgreSqlContainer(IMAGE).start()
	const url = container.getConnectionUri()
	const database = openDatabase(url)
	await migrateDatabase(database)
	return {
		url,
		database,
		stop: async () => {
			await database.$client.end()
			await container.stop()
		},
	}
}
