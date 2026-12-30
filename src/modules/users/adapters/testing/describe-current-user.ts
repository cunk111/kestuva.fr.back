import { describe, expect, it } from "vitest"
import type { CurrentUser } from "../../application/current-user.ts"
import type { User } from "../../domain/user.ts"

type Requests = {
	fromUser: () => Promise<{ user: User; currentUser: CurrentUser }>
	fromVisitor: () => Promise<CurrentUser>
}

// What every version of the port must do (T4 of the constitution).
export function describeCurrentUser(version: string, requests: Requests) {
	describe(`CurrentUser, ${version}`, () => {
		it("finds the User who sends the request, and nothing more than the domain knows", async () => {
			const { user, currentUser } = await requests.fromUser()

			expect(await currentUser.find()).toEqual(user)
		})

		it("finds nobody when a Visitor sends it", async () => {
			const currentUser = await requests.fromVisitor()

			expect(await currentUser.find()).toBeNull()
		})
	})
}
