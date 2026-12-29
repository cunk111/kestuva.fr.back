import type { operations } from "@cunk111/kestuva-contract"
import contract from "@cunk111/kestuva-contract/openapi.json" with {
	type: "json",
}
import { Ajv2020 } from "ajv/dist/2020.js"

export type OperationId = keyof operations

type Answer = { description?: string; content?: unknown; $ref?: string }

type Operation = {
	operationId: string
	requestBody?: unknown
	responses: Record<string, Answer | undefined>
}

// OpenAPI 3.1 writes its schemas in this version of JSON Schema. The whole contract is given at once, so that
// a schema can refer to another one.
export const contractSchemas = new Ajv2020({ allErrors: true, strict: false })
contractSchemas.addSchema(contract, "contract", undefined, false)

const paths: Record<string, Record<string, Operation>> = contract.paths

// "pointer" is where the operation is in the contract, written as in a $ref.
export function findOperation(operationId: string) {
	for (const [path, methods] of Object.entries(paths)) {
		for (const [method, operation] of Object.entries(methods)) {
			if (operation.operationId === operationId) {
				const pointer = `#/paths/${path.replaceAll("/", "~1")}/${method}`
				return { path, method, operation, pointer }
			}
		}
	}
	throw new Error(`The contract has no operation ${operationId}.`)
}
