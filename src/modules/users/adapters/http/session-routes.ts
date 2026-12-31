import type { FastifyInstance } from "fastify"
import { contractRoute } from "../../../../shared/http/contract-route.ts"
import {
	askBetterAuth,
	readUser,
	unexpectedAnswer,
} from "../better-auth/ask-better-auth.ts"
import { betterAuthCurrentUser } from "../better-auth/better-auth-current-user.ts"
import type { Auth } from "../better-auth/create-auth.ts"

// Turns the answers of Better Auth into those of our contract (ADR 0005).
export function serveSession(server: FastifyInstance, auth: Auth): void {
	contractRoute(server, "signIn", async ({ body }, request) => {
		const { email, password } = body
		const path = "/sign-in/email"
		const response = await askBetterAuth(auth, {
			method: "POST",
			path,
			visitorAddress: request.ip,
			body: { email, password },
		})
		if (response.status === 429) {
			return {
				status: 429,
				body: { error: "too-many-attempts" },
				headers: { "retry-after": response.headers.get("x-retry-after") ?? "" },
			}
		}
		// 400 is for a text that cannot be an email: for the person who typed it, a wrong email like another.
		if (response.status === 400 || response.status === 401) {
			return { status: 401, body: { error: "wrong-credentials" } }
		}
		const user = response.ok ? await readUser(response) : null
		if (user === null) throw unexpectedAnswer(path, response)
		return {
			status: 200,
			body: { user: { name: user.name } },
			headers: cookiesOf(response),
		}
	})

	contractRoute(server, "getSession", async (_received, request) => {
		const path = "/get-session"
		const response = await askBetterAuth(auth, {
			method: "GET",
			path,
			cookie: request.headers.cookie,
		})
		// 401: the User signed out in another tab while this visit was being written.
		if (!response.ok && response.status !== 401) {
			throw unexpectedAnswer(path, response)
		}
		const user = await readUser(response)
		return {
			status: 200,
			body: { user: user && { name: user.name } },
			// A copy kept on the way could show a User who has signed out.
			headers: { ...cookiesOf(response), "cache-control": "no-store" },
		}
	})

	contractRoute(server, "signOut", async (_received, request) => {
		const path = "/sign-out"
		const { cookie } = request.headers
		const response = await askBetterAuth(auth, {
			method: "POST",
			path,
			cookie,
		})
		// Better Auth says yes even when the database did not erase the session, and a copy of the cookie would
		// still open it. So we look, and the User learns that signing out failed (plan 009, D13).
		const left = await betterAuthCurrentUser(auth, cookie).find()
		if (!response.ok || left !== null) throw unexpectedAnswer(path, response)
		return { status: 204, body: undefined, headers: cookiesOf(response) }
	})
}

function cookiesOf(response: Response) {
	return { "set-cookie": response.headers.getSetCookie() }
}
