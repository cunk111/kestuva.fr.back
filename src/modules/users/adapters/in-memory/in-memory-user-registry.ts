import type { UserRegistry } from "../../application/user-registry.ts"
import type { User } from "../../domain/user.ts"

export function inMemoryUserRegistry(): UserRegistry {
	const users = new Map<string, User>()
	return {
		save: async ({ name, email }) => {
			const key = email.toLowerCase()
			const user = { id: users.get(key)?.id ?? crypto.randomUUID(), name }
			users.set(key, user)
			return user
		},
	}
}
