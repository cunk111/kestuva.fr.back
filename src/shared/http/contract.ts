import type { operations } from "@cunk111/kestuva-contract"
import contract from "@cunk111/kestuva-contract/openapi.json" with {
	type: "json",
}
import { Ajv2020 } from "ajv/dist/2020.js"

export type OperationId = keyof operations

type Answer = { description?: string; content?: unknown; $ref?: string }

type Parameter = { name: string; in: string; required?: boolean }

type Operation = {
	operationId: string
	parameters?: readonly (Parameter | { $ref: string })[]
	requestBody?: unknown
	responses: Record<string, Answer | undefined>
}

// OpenAPI 3.1 writes its schemas in this version of JSON Schema. The whole contract is given at once, so that
// a schema can refer to another one.
export const contractSchemas = new Ajv2020({ allErrors: true, strict: false })
contractSchemas.addSchema(contract, "contract", undefined, false)

const sharedParameters: Record<string, Parameter | undefined> =
	contract.components.parameters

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

// The schema of what comes in one part of the address: its path, or its query. Other parameters than those of
// the contract are accepted, and the route never sees them in its types.
export function addressSchema(operationId: string, part: "path" | "query") {
	const { operation, pointer } = findOperation(operationId)
	const parameters = (operation.parameters ?? [])
		.map((parameter, index) =>
			locate(parameter, `${pointer}/parameters/${index}`),
		)
		.filter((parameter) => parameter.in === part)
	return {
		type: "object",
		required: parameters
			.filter(({ required }) => required)
			.map(({ name }) => name),
		properties: Object.fromEntries(
			parameters.map(({ name, pointer }) => [
				name,
				{ $ref: `contract${pointer}/schema` },
			]),
		),
	}
}

function locate(parameter: Parameter | { $ref: string }, pointer: string) {
	if (!("$ref" in parameter)) {
		return { ...parameter, pointer }
	}
	const shared =
		sharedParameters[parameter.$ref.replace("#/components/parameters/", "")]
	if (shared === undefined) {
		throw new Error(`The contract has no parameter ${parameter.$ref}.`)
	}
	return { ...shared, pointer: parameter.$ref }
}
