import type { Result } from "../../../shared/domain/result.ts"
import { success } from "../../../shared/domain/result.ts"
import { readUserName, type User, type UserNameError } from "../domain/user.ts"
import type { Registration, UserRegistry } from "./user-registry.ts"

export async function saveDemoUser(
	registry: UserRegistry,
	registration: Registration,
): Promise<Result<User, UserNameError>> {
	const name = readUserName(registration.name)
	if (!name.ok) {
		return name
	}
	return success(await registry.save({ ...registration, name: name.value }))
}
