import type { UserRegistry } from "../../application/user-registry.ts"
import type { Auth } from "./create-auth.ts"

// Better Auth's name for signing in with an email and a password.
const CREDENTIAL = "credential"

// Signing up is disabled, so Users are created through what Better Auth offers to its plugins (ADR 0005).
export function betterAuthUserRegistry(auth: Auth): UserRegistry {
	return {
		save: async ({ name, email, password }) => {
			const { internalAdapter: users, password: passwords } =
				await auth.$context
			const hash = await passwords.hash(password)

			const found = await users.findUserByEmail(email)
			const { id } =
				found === null
					? await users.createUser({ name, email }, { method: "admin" })
					: await users.updateUser(found.user.id, { name })

			// Looked for even when the User already existed: a first run can have stopped between the two.
			const account = await users.findCredentialAccount(id)
			if (account === null) {
				await users.linkAccount({
					userId: id,
					providerId: CREDENTIAL,
					accountId: id,
					password: hash,
				})
			} else {
				await users.updatePassword(id, hash)
			}
			return { id, name }
		},
	}
}
