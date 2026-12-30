import { betterAuthUserRegistry } from "../modules/users/adapters/better-auth/better-auth-user-registry.ts"
import { createAuth } from "../modules/users/adapters/better-auth/create-auth.ts"
import { saveDemoUser } from "../modules/users/application/save-demo-user.ts"
import { runCommand } from "./run-command.ts"

// Creates the Demo User, or puts back their name and their password (plan 009, D10).
await runCommand(async (database, { siteUrl, authSecret, demoUser }) => {
	const auth = createAuth(database, { siteUrl, secret: authSecret })
	const saved = await saveDemoUser(betterAuthUserRegistry(auth), demoUser)
	if (!saved.ok) {
		throw new Error(`Wrong DEMO_USER_NAME: ${saved.error.kind}`)
	}
	console.log("The Demo User is ready.")
})
