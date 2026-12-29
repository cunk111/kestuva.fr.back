import type { CurrentUser } from "../../application/current-user.ts"
import type { User } from "../../domain/user.ts"

export function inMemoryCurrentUser(user: User | null): CurrentUser {
	return { find: async () => user }
}
