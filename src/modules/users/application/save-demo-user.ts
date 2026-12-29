import type { Result } from "../../../shared/domain/result.ts"
import { success } from "../../../shared/domain/result.ts"
import type { User, UserNameError } from "../domain/user.ts"
import type { Registration, UserRegistry } from "./user-registry.ts"

export async function saveDemoUser(
	registry: UserRegistry,
	registration: Registration,
): Promise<Result<User, UserNameError>> {
	return success(await registry.save(registration))
}
