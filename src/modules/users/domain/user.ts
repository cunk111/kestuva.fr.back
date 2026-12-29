import type { Result } from "../../../shared/domain/result.ts"
import { success } from "../../../shared/domain/result.ts"

export type User = Readonly<{ id: string; name: string }>

export type UserNameError =
	{ kind: "empty-name" } | { kind: "name-too-long"; maxLength: number }

export function readUserName(name: string): Result<string, UserNameError> {
	return success(name)
}
