import type { FastifyInstance } from "fastify"

export type DemoUserCredentials = Readonly<{ email: string; password: string }>

export function serveDemoUser(
	_server: FastifyInstance,
	_credentials: DemoUserCredentials,
) {}
