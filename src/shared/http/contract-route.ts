import type { operations } from "@cunk111/kestuva-contract"
import type { FastifyInstance, FastifyRequest } from "fastify"
import {
	addressSchema,
	contractSchemas,
	findOperation,
	type OperationId,
} from "./contract.ts"

type JsonOf<Message> = Message extends {
	content: { "application/json": infer Json }
}
	? Json
	: undefined

type BodyOf<Id extends OperationId> = JsonOf<operations[Id]["requestBody"]>

// What the contract expects of an operation, once checked. A part that it does not have is undefined.
export type RequestTo<Id extends OperationId> = {
	body: BodyOf<Id>
	path: operations[Id]["parameters"]["path"]
	query: operations[Id]["parameters"]["query"]
}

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
	received: RequestTo<Id>,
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
	const isPath = contractSchemas.compile<RequestTo<Id>["path"]>(
		addressSchema(operationId, "path"),
	)
	const isQuery = contractSchemas.compile<RequestTo<Id>["query"]>(
		addressSchema(operationId, "query"),
	)
	server.route({
		method,
		// The contract writes {productId} where Fastify writes :productId.
		url: path.replaceAll(/\{(\w+)\}/g, ":$1"),
		handler: async (request, reply) => {
			const {
				body: sent,
				params,
				query,
			}: Record<"body" | "params" | "query", unknown> = request
			if (!isBody(sent) || !isPath(params) || !isQuery(query)) {
				return reply.code(400).send({ error: "invalid-request" })
			}
			const {
				status,
				body,
				headers = {},
			} = await route({ body: sent, path: params, query }, request)
			return reply.code(status).headers(headers).send(body)
		},
	})
}
