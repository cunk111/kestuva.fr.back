import type { FastifyInstance } from "fastify"
import { contractRoute } from "../../../../shared/http/contract-route.ts"

export type DemoUserCredentials = Readonly<{ email: string; password: string }>

// They are public on purpose: a button of the sign-in puts them in the form (plan 009, D9).
export function serveDemoUser(
	server: FastifyInstance,
	{ email, password }: DemoUserCredentials,
) {
	contractRoute(server, "getDemoUserCredentials", () => ({
		status: 200,
		body: { email, password },
	}))
}
