import { readConfig } from "./config.ts"
import { serveDemoUser } from "./modules/users/adapters/http/demo-user-route.ts"
import { createServer } from "./shared/http/create-server.ts"

// The only place where the parts of the application meet (A4).
const config = readConfig(process.env)
const server = createServer(process.stdout)
serveDemoUser(server, config.demoUser)

// Lets the requests under way finish when the container stops.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
	process.once(signal, () => void server.close())
}

await server.listen({ host: config.host, port: config.port })
