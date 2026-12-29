export type Config = {
	environment: "development" | "production"
	host: string
	port: number
	// The address people type to open the site.
	siteUrl: string
}

export function readConfig(_env: Record<string, string | undefined>): Config {
	return { environment: "development", host: "", port: 0, siteUrl: "" }
}
