import { readConfig } from "../config.ts"
import { migrateDatabase, openDatabase } from "../shared/database/database.ts"

const database = openDatabase(readConfig(process.env).database.url)
try {
	await migrateDatabase(database)
	console.log("The database is up to date.")
} finally {
	await database.$client.end()
}
