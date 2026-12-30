import { describeCurrentUser } from "../testing/describe-current-user.ts"
import { inMemoryCurrentUser } from "./in-memory-current-user.ts"

const user = { id: "1", name: "Robinson Crusoe" }

describeCurrentUser("in memory", {
	fromUser: async () => ({ user, currentUser: inMemoryCurrentUser(user) }),
	fromVisitor: async () => inMemoryCurrentUser(null),
})
