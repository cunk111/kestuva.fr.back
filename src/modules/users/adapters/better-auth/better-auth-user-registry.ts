import type { UserRegistry } from "../../application/user-registry.ts"
import type { Auth } from "./create-auth.ts"

export function betterAuthUserRegistry(_auth: Auth): UserRegistry {
	return { save: async ({ name }) => ({ id: "", name }) }
}
