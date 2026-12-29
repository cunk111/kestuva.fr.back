import type { operations } from "@cunk111/kestuva-contract"
import type { FastifyInstance, FastifyRequest } from "fastify"
import { contractSchemas, findOperation, type OperationId } from "./contract.ts"

type JsonOf<Message> = Message extends {
	content: { "application/json": infer Json }
}
	? Json
	: undefined

type BodyOf<Id extends OperationId> = JsonOf<operations[Id]["requestBody"]>

type ResponsesOf<Id extends OperationId> = operations[Id]["responses"]

// One of the answers that the contract gives to the operation: its status and the body that goes with it.
export type AnswerTo<Id extends OperationId> = {
	[Status in keyof ResponsesOf<Id>]: {
		status: Status & number
		body: JsonOf<ResponsesOf<Id>[Status]>
		headers?: Record<string, string | string[]>
	}
}[keyof ResponsesOf<Id>]

export type Route<Id extends OperationId> = (
	body: BodyOf<Id>,
	request: FastifyRequest,
) => AnswerTo<Id> | Promise<AnswerTo<Id>>

// Serves an operation of the contract. The address, the method and the check of the request come from the
// contract, so a route cannot say something else (C6, SEC3).
export function contractRoute<Id extends OperationId>(
	server: FastifyInstance,
	operationId: Id,
	route: NoInfer<Route<Id>>,
): void {
	const { path, method, operation, pointer } = findOperation(operationId)
	// Not in Fastify's own validator: it reads an older version of JSON Schema, and does not tell TypeScript
	// what the body is.
	const isBody = contractSchemas.compile<BodyOf<Id>>(
		operation.requestBody === undefined
			? {}
			: {
					$ref: `contract${pointer}/requestBody/content/application~1json/schema`,
				},
	)
	server.route({
		method,
		url: path,
		handler: async (request, reply) => {
			const received: unknown = request.body
			if (!isBody(received)) {
				return reply.code(400).send({ error: "invalid-request" })
			}
			const { status, body, headers = {} } = await route(received, request)
			return reply.code(status).headers(headers).send(body)
		},
	})
}
