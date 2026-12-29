import type { LightMyRequestResponse } from "fastify"
import { contractSchemas, findOperation } from "../contract.ts"

// Compares an answer with what the contract says about the operation (C6). An empty list means that they
// agree.
export function contractProblems(
	operationId: string,
	response: LightMyRequestResponse,
): string[] {
	const { pointer, operation } = findOperation(operationId)
	const status = String(response.statusCode)
	const expected = operation.responses[status]
	if (expected === undefined) {
		return [`the contract has no answer ${status}`]
	}
	if (expected.content === undefined && expected.$ref === undefined) {
		return response.body === "" ? [] : ["the answer should be empty"]
	}
	const start = expected.$ref ?? `${pointer}/responses/${status}`
	const isValid = contractSchemas.compile({
		$ref: `contract${start}/content/application~1json/schema`,
	})
	return isValid(response.json())
		? []
		: (isValid.errors ?? []).map(
				({ instancePath, message }) => `${instancePath} ${message}`,
			)
}
