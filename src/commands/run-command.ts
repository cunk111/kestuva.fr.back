import { type Config, readConfig } from "../config.ts"
import { type Database, openDatabase } from "../shared/database/database.ts"
import { maskSecrets } from "../shared/http/mask-secrets.ts"

// Gives the database to a command, and closes it afterwards. An error is written like a line of log: the
// output of a container is kept, and a query that failed holds the email of the Demo User (SEC5).
export async function runCommand(
	command: (database: Database, config: Config) => Promise<void>,
) {
	const config = readConfig(process.env)
	const database = openDatabase(config.database.url)
	try {
		await command(database, config)
	} catch (error) {
		const { message, cause } =
			error instanceof Error ? error : new Error(String(error))
		console.error(maskSecrets(cause ? `${cause}\n${message}` : message))
		process.exitCode = 1
	} finally {
		await database.$client.end()
	}
}
