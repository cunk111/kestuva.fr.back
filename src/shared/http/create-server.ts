import type { Writable } from "node:stream"
import Fastify, { type FastifyError, type FastifyReply } from "fastify"
import { maskSecrets } from "./mask-secrets.ts"

const refuse = (reply: FastifyReply) =>
	reply.code(400).send({ error: "invalid-request" })

export function createServer(logs: Writable) {
	const server = Fastify({
		// An address that Fastify cannot read, or finds too long, does not reach the error handler below.
		frameworkErrors: (_error, _request, reply) => refuse(reply),
		// Only the front calls the back (A6), so what it says of the address of a Visitor is trusted, and nothing
		// before it: a browser can write anything there. Fastify ignores a number of hops, hence the function.
		trustProxy: (_address, hop) => hop === 0,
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
		if ((error.statusCode ?? 500) < 500) {
			// Always 400, whatever Fastify would say: the contract has no other status for it.
			return refuse(reply)
		}
		// The caller learns nothing about what broke: only the logs say it.
		request.log.error(error)
		return reply.code(500).send({ error: "unexpected" })
	})

	return server
}
