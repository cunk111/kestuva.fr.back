// What a function returns when it can fail for a business reason (K6): the caller must look at "ok" before
// it can read the value.
export type Result<Value, Failure> =
	{ ok: true; value: Value } | { ok: false; error: Failure }

export const success = <Value>(value: Value) => ({ ok: true, value }) as const

export const failure = <const Failure>(error: Failure) =>
	({ ok: false, error }) as const
