import type { operations } from "@cunk111/kestuva-contract"
import type { FastifyInstance, FastifyRequest } from "fastify"
import type { OperationId } from "./contract.ts"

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

export function contractRoute<Id extends OperationId>(
	_server: FastifyInstance,
	_operationId: Id,
	_route: NoInfer<Route<Id>>,
): void {}
