import type { Result } from "../../../shared/domain/result.ts"
import { failure, success } from "../../../shared/domain/result.ts"
import type { User } from "../domain/user.ts"
import type { CurrentUser } from "./current-user.ts"

export type NotSignedIn = { kind: "not-signed-in" }

export async function getCurrentUser(
	currentUser: CurrentUser,
): Promise<Result<User, NotSignedIn>> {
	const user = await currentUser.find()
	return user === null ? failure({ kind: "not-signed-in" }) : success(user)
}
