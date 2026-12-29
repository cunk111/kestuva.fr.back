import type { Result } from "../../../shared/domain/result.ts"
import { failure } from "../../../shared/domain/result.ts"
import type { User } from "../domain/user.ts"
import type { CurrentUser } from "./current-user.ts"

export type NotSignedIn = { kind: "not-signed-in" }

export async function getCurrentUser(
	_currentUser: CurrentUser,
): Promise<Result<User, NotSignedIn>> {
	return failure({ kind: "not-signed-in" })
}
