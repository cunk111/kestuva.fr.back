import { readConfig } from "../config.ts"
import { betterAuthUserRegistry } from "../modules/users/adapters/better-auth/better-auth-user-registry.ts"
import { createAuth } from "../modules/users/adapters/better-auth/create-auth.ts"
import { saveDemoUser } from "../modules/users/application/save-demo-user.ts"
import { openDatabase } from "../shared/database/database.ts"

// Creates the Demo User, or puts back their name and their password (plan 009, D10).
const config = readConfig(process.env)
const database = openDatabase(config.database.url)
try {
	const auth = createAuth(database, {
		siteUrl: config.siteUrl,
		secret: config.authSecret,
	})
	const saved = await saveDemoUser(
		betterAuthUserRegistry(auth),
		config.demoUser,
	)
	if (!saved.ok) {
		throw new Error(`Wrong DEMO_USER_NAME: ${saved.error.kind}`)
	}
	console.log("The Demo User is ready.")
} finally {
	await database.$client.end()
}
