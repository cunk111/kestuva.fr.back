import type { FastifyInstance } from "fastify"
import type { Auth } from "../better-auth/create-auth.ts"

export function serveSession(_server: FastifyInstance, _auth: Auth): void {}
