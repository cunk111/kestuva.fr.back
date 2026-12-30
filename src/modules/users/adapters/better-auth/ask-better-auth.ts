import { Ajv2020 } from "ajv/dist/2020.js"
import type { User } from "../../domain/user.ts"
import type { Auth } from "./create-auth.ts"

type Question = Readonly<{
	method: "GET" | "POST"
	path: string
	cookie?: string | undefined
	visitorAddress?: string
	body?: Readonly<Record<string, string>>
}>

// Calls Better Auth's handler without leaving the process. Its functions would be simpler to call, but they skip
// the limit on attempts (ADR 0005).
export async function askBetterAuth(
	auth: Auth,
	{ method, path, cookie, visitorAddress, body }: Question,
): Promise<Response> {
	const { baseURL } = await auth.$context
	const headers = new Headers({
		// Better Auth refuses a request that another site made the browser send. Such a request never gets here:
		// our routes only accept JSON or DELETE, which a browser does not send to another site without asking.
		origin: new URL(baseURL).origin,
	})
	if (cookie !== undefined) headers.set("cookie", cookie)
	if (visitorAddress !== undefined) {
		headers.set("x-forwarded-for", visitorAddress)
	}
	if (body !== undefined) headers.set("content-type", "application/json")

	return auth.handler(
		new Request(`${baseURL}${path}`, {
			method,
			headers,
			...(body && { body: JSON.stringify(body) }),
		}),
	)
}

const holdsUser = new Ajv2020().compile<{ user: User }>({
	type: "object",
	required: ["user"],
	properties: {
		user: {
			type: "object",
			required: ["id", "name"],
			properties: { id: { type: "string" }, name: { type: "string" } },
		},
	},
})

// The User in an answer of Better Auth, or null. The rest of the answer is dropped: it holds the token of the
// session and the email.
export async function readUser(response: Response): Promise<User | null> {
	const answer: unknown = await response.json()
	return holdsUser(answer)
		? { id: answer.user.id, name: answer.user.name }
		: null
}

export function unexpectedAnswer(path: string, { status }: Response): Error {
	return new Error(`Better Auth answered ${status} to ${path}`)
}
