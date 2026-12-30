import type { CurrentUser } from "../../application/current-user.ts"
import type { Auth } from "./create-auth.ts"

export function betterAuthCurrentUser(
	_auth: Auth,
	_cookie: string | undefined,
): CurrentUser {
	return { find: async () => null }
}
