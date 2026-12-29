import type { Writable } from "node:stream"
import Fastify from "fastify"

export function createServer(logs: Writable) {
	return Fastify({ logger: { stream: logs } })
}
