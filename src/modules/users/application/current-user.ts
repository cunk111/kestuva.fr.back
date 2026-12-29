import type { User } from "../domain/user.ts"

// Says who sends the request under way: a User, or null for a Visitor.
export type CurrentUser = {
	find(): Promise<User | null>
}
