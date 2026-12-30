import type { FastifyInstance, FastifyRequest } from "fastify"
import type { CurrentUser } from "../../application/current-user.ts"
import { getCurrentUser } from "../../application/get-current-user.ts"

// Refuses Visitors on every route of this part of the server, whatever the method, and before reading what they
// send. Give it a part of its own, made with "server.register".
export function requireUser(
	routes: FastifyInstance,
	currentUserOf: (request: FastifyRequest) => CurrentUser,
): void {
	routes.addHook("onRequest", async (request, reply) => {
		const result = await getCurrentUser(currentUserOf(request))
		if (!result.ok) {
			return reply.code(401).send({ error: result.error.kind })
		}
	})
}
