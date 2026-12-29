import type { UserRegistry } from "../../application/user-registry.ts"

export function inMemoryUserRegistry(): UserRegistry {
	return { save: async ({ name }) => ({ id: "", name }) }
}
