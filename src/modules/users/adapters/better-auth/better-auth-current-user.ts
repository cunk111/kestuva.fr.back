import type { CurrentUser } from "../../application/current-user.ts"
import { askBetterAuth, readUser, unexpectedAnswer } from "./ask-better-auth.ts"
import type { Auth } from "./create-auth.ts"

export function betterAuthCurrentUser(
	auth: Auth,
	cookie: string | undefined,
): CurrentUser {
	return {
		find: async () => {
			const response = await askBetterAuth(auth, {
				method: "GET",
				// Only GET /session is a visit that starts the 7 days again: it also sends the new cookie.
				path: "/get-session?disableRefresh=true",
				cookie,
			})
			if (!response.ok) throw unexpectedAnswer("/get-session", response)
			return readUser(response)
		},
	}
}
