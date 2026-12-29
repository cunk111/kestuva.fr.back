import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import type { Database } from "../../../../shared/database/database.ts"
import { accounts, sessions, users, verifications } from "./tables.ts"

export type AuthSettings = Readonly<{ siteUrl: string; secret: string }>

export type Auth = ReturnType<typeof createAuth>

// Its handler and its routes are never exposed (ADR 0005).
export function createAuth(
	database: Database,
	{ siteUrl, secret }: AuthSettings,
) {
	return betterAuth({
		baseURL: siteUrl,
		secret,
		database: drizzleAdapter(database, {
			provider: "pg",
			usePlural: true,
			schema: { users, sessions, accounts, verifications },
		}),
		emailAndPassword: { enabled: true, disableSignUp: true },
		telemetry: { enabled: false },
	})
}
