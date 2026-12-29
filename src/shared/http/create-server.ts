import type { Writable } from "node:stream"
import Fastify, { type FastifyError } from "fastify"
import { maskSecrets } from "./mask-secrets.ts"

export function createServer(logs: Writable) {
	const server = Fastify({
		logger: {
			stream: logs,
			hooks: { streamWrite: maskSecrets },
			serializers: {
				// Neither the IP address nor what follows "?": both can say who somebody is (SEC5).
				req: ({ method, url }) => ({ method, path: url.split("?")[0] }),
			},
		},
	})

	server.setNotFoundHandler((_request, reply) =>
		reply.code(404).send({ error: "not-found" }),
	)

	server.setErrorHandler((error: FastifyError, request, reply) => {
		const status = error.statusCode ?? 500
		if (status < 500) {
			return reply.code(status).send({ error: "invalid-request" })
		}
		// The caller learns nothing about what broke: only the logs say it.
		request.log.error(error)
		return reply.code(500).send({ error: "unexpected" })
	})

	return server
}
