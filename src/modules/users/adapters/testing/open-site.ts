import { Writable } from "node:stream"
import type { Database } from "../../../../shared/database/database.ts"
import { createServer } from "../../../../shared/http/create-server.ts"
import { betterAuthUserRegistry } from "../better-auth/better-auth-user-registry.ts"
import { createAuth } from "../better-auth/create-auth.ts"
import { users } from "../better-auth/tables.ts"
import { serveSession } from "../http/session-routes.ts"

export const robinson = {
	name: "Robinson Crusoe",
	email: "robinson@example.com",
	password: "a fictional password",
}

let lastAddress = 0

// The attempts are counted for the whole process, so each test comes from its own place.
export const newAddress = () => `198.51.100.${++lastAddress}`

type Settings = { siteUrl?: string }

// The back with its real authentication, on a real database where Robinson is the only User.
export async function openSite(database: Database, settings?: Settings) {
	// Their sessions and accounts go with them.
	await database.delete(users)
	const site = createSite(database, settings)
	const user = await betterAuthUserRegistry(site.auth).save(robinson)
	return { ...site, user }
}

export function createSite(
	database: Database,
	{ siteUrl = "https://kestuva.example" }: Settings = {},
) {
	const logs: string[] = []
	const server = createServer(
		new Writable({
			write: (chunk, _encoding, done) => {
				logs.push(String(chunk))
				done()
			},
		}),
	)
	const auth = createAuth(database, {
		siteUrl,
		secret: "a fictional secret, for the tests only",
		log: server.log,
	})
	serveSession(server, auth)

	const signIn = (
		credentials: { email?: string; password?: string } = {},
		address = newAddress(),
	) =>
		server.inject({
			method: "POST",
			url: "/session",
			headers: { "x-forwarded-for": address },
			payload: {
				email: robinson.email,
				password: robinson.password,
				...credentials,
			},
		})

	return {
		server,
		auth,
		logs,
		signIn,
		// What the browser of somebody who has just signed in sends back.
		signInAndKeepCookie: async () => {
			const [cookie] = (await signIn()).cookies
			return cookie === undefined ? "" : `${cookie.name}=${cookie.value}`
		},
		visit: (cookie?: string) =>
			server.inject({ url: "/session", headers: cookie ? { cookie } : {} }),
		signOut: (cookie?: string) =>
			server.inject({
				method: "DELETE",
				url: "/session",
				headers: cookie ? { cookie } : {},
			}),
	}
}
