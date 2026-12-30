import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import type { FastifyBaseLogger } from "fastify"
import type { Database } from "../../../../shared/database/database.ts"
import { accounts, sessions, users, verifications } from "./tables.ts"

const DAY = 24 * 60 * 60

export type AuthSettings = Readonly<{
	siteUrl: string
	secret: string
	// Without it, Better Auth writes to the console.
	log?: FastifyBaseLogger
}>

export type Auth = ReturnType<typeof createAuth>

// Its handler and its routes are never exposed (ADR 0005).
export function createAuth(
	database: Database,
	{ siteUrl, secret, log }: AuthSettings,
) {
	return betterAuth({
		// With https, the cookies are "Secure". Over plain http they cannot be: a phone would refuse them
		// (plan 009, D14).
		baseURL: siteUrl,
		secret,
		database: drizzleAdapter(database, {
			provider: "pg",
			usePlural: true,
			schema: { users, sessions, accounts, verifications },
		}),
		emailAndPassword: { enabled: true, disableSignUp: true },
		// 0: each visit starts the 7 days again. By default, only one visit a day would.
		session: { expiresIn: 7 * DAY, updateAge: 0 },
		rateLimit: {
			enabled: true,
			// Not in the database: IP addresses would be written there (ADR 0005).
			storage: "memory",
			customRules: {
				"/sign-in/email": { window: 5 * 60, max: 10 },
				// Every page asks who is there, and several people can share one address.
				"/get-session": false,
				"/sign-out": false,
			},
		},
		advanced: { cookiePrefix: "kestuva" },
		databaseHooks: {
			session: {
				create: {
					// The only real personal data the site would hold (SEC7).
					before: async (session) => ({
						data: { ...session, ipAddress: null, userAgent: null },
					}),
				},
			},
		},
		// An error of the database then reaches our server, which logs it. Otherwise it would go straight to the
		// console, with the email in it.
		onAPIError: { throw: true },
		...(log && {
			logger: {
				log: (level, message, ...details: unknown[]) =>
					log[level](
						{ err: details.find((detail) => detail instanceof Error) },
						message,
					),
			},
		}),
		telemetry: { enabled: false },
	})
}
