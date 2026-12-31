import { readConfig } from "./config.ts"
import { drizzleProductShelf } from "./modules/products/adapters/drizzle/drizzle-product-shelf.ts"
import { serveProducts } from "./modules/products/adapters/http/product-routes.ts"
import { createAuth } from "./modules/users/adapters/better-auth/create-auth.ts"
import { serveDemoUser } from "./modules/users/adapters/http/demo-user-route.ts"
import { serveSession } from "./modules/users/adapters/http/session-routes.ts"
import { openDatabase } from "./shared/database/database.ts"
import { createServer } from "./shared/http/create-server.ts"

// The only place where the parts of the application meet (A4).
const config = readConfig(process.env)
const server = createServer(process.stdout)
const database = openDatabase(config.database.url)
const auth = createAuth(database, {
	siteUrl: config.siteUrl,
	secret: config.authSecret,
	log: server.log,
})
serveDemoUser(server, config.demoUser)
serveSession(server, auth)
serveProducts(server, drizzleProductShelf(database))

// Without this, the whole server would stop when PostgreSQL restarts. The next query connects again.
database.$client.on("error", (error) => server.log.error(error))
server.addHook("onClose", () => database.$client.end())

// Lets the requests under way finish when the container stops.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
	process.once(signal, () => void server.close())
}

await server.listen({ host: config.host, port: config.port })
