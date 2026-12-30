import { migrateDatabase } from "../shared/database/database.ts"
import { runCommand } from "./run-command.ts"

await runCommand(async (database) => {
	await migrateDatabase(database)
	console.log("The database is up to date.")
})
