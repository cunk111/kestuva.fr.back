import type { Result } from "../../../shared/domain/result.ts"
import { failure, success } from "../../../shared/domain/result.ts"

export type User = Readonly<{ id: string; name: string }>

export type UserNameError =
	{ kind: "empty-name" } | { kind: "name-too-long"; maxLength: number }

// The Menu shows it on one line of a phone. The contract has the same limit.
const MAX_LENGTH = 50

export function readUserName(name: string): Result<string, UserNameError> {
	const tidyName = name.trim()
	if (tidyName === "") {
		return failure({ kind: "empty-name" })
	}
	// Spread, because "length" counts an emoji as two characters and the contract counts it as one.
	if ([...tidyName].length > MAX_LENGTH) {
		return failure({ kind: "name-too-long", maxLength: MAX_LENGTH })
	}
	return success(tidyName)
}
