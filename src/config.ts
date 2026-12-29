import { Ajv2020 } from "ajv/dist/2020.js"

export type Config = {
	environment: "development" | "production"
	host: string
	port: number
	// The address people type to open the site.
	siteUrl: string
	database: { url: string }
	// Better Auth signs its cookies with it.
	authSecret: string
	demoUser: { name: string; email: string; password: string }
}

type Variables = {
	NODE_ENV: Config["environment"]
	HOST: string
	PORT: number
	SITE_URL: string
	DATABASE_URL: string
	AUTH_SECRET: string
	DEMO_USER_NAME: string
	DEMO_USER_EMAIL: string
	DEMO_USER_PASSWORD: string
}

const isAddress = (protocol: RegExp) => (value: string) =>
	URL.canParse(value) && protocol.test(new URL(value).protocol)

// Written in .env.example, so known to everybody.
const SECRET_OF_THE_EXAMPLE = "only-for-development-on-my-computer"

// Every variable is a text: "coerceTypes" turns the port into a number.
const ajv = new Ajv2020({
	allErrors: true,
	coerceTypes: true,
	formats: {
		"web-address": isAddress(/^https?:$/),
		"postgres-address": isAddress(/^postgres(ql)?:$/),
	},
})

const areVariables = ajv.compile<Variables>({
	type: "object",
	required: [
		"NODE_ENV",
		"HOST",
		"PORT",
		"SITE_URL",
		"DATABASE_URL",
		"AUTH_SECRET",
		"DEMO_USER_NAME",
		"DEMO_USER_EMAIL",
		"DEMO_USER_PASSWORD",
	],
	properties: {
		NODE_ENV: { enum: ["development", "production"] },
		HOST: { type: "string", minLength: 1 },
		PORT: { type: "integer", minimum: 1, maximum: 65535 },
		SITE_URL: { type: "string", format: "web-address" },
		DATABASE_URL: { type: "string", format: "postgres-address" },
		AUTH_SECRET: { type: "string", minLength: 32 },
		// Its own rule is in the domain.
		DEMO_USER_NAME: { type: "string" },
		// The limits of the contract. Better Auth asks for 8 characters or more.
		DEMO_USER_EMAIL: {
			type: "string",
			pattern: "^[^@\\s]+@[^@\\s]+$",
			maxLength: 254,
		},
		DEMO_USER_PASSWORD: { type: "string", minLength: 8, maxLength: 128 },
	},
	if: { properties: { NODE_ENV: { const: "production" } } },
	// biome-ignore lint/suspicious/noThenProperty: "then" is a keyword of JSON Schema, not a promise.
	then: {
		properties: {
			SITE_URL: { type: "string", pattern: "^https://" },
			AUTH_SECRET: { type: "string", not: { const: SECRET_OF_THE_EXAMPLE } },
		},
	},
})

// Throws rather than returning a Result: the application must not start (SEC2).
export function readConfig(env: Record<string, string | undefined>): Config {
	const variables: unknown = { ...env }
	if (!areVariables(variables)) {
		const problems = (areVariables.errors ?? [])
			.filter(({ keyword }) => keyword !== "if")
			// The names and the rules only: a value can be a secret.
			.map(({ instancePath, message }) =>
				`- ${instancePath.slice(1)} ${message}`.replace("-  ", "- "),
			)
		throw new Error(
			`Wrong environment variables, see .env.example:\n${problems.join("\n")}`,
		)
	}
	return {
		environment: variables.NODE_ENV,
		host: variables.HOST,
		port: variables.PORT,
		siteUrl: variables.SITE_URL,
		database: { url: variables.DATABASE_URL },
		authSecret: variables.AUTH_SECRET,
		demoUser: {
			name: variables.DEMO_USER_NAME,
			email: variables.DEMO_USER_EMAIL,
			password: variables.DEMO_USER_PASSWORD,
		},
	}
}
