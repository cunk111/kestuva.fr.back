import type { FastifyInstance, FastifyRequest } from "fastify"
import type { CurrentUser } from "../../application/current-user.ts"

export function requireUser(
	_routes: FastifyInstance,
	_currentUserOf: (request: FastifyRequest) => CurrentUser,
): void {}
