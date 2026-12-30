// The last two hold the values of a query that failed: "params" for Drizzle, "detail" for PostgreSQL.
const SECRET_KEY =
	/password|token|secret|cookie|authorization|^params$|^detail$/i
// Drizzle also writes them in the message of the error, which its stack repeats.
const QUERY_VALUES =
	/(Failed query: [\s\S]*?\nparams: )[\s\S]*?(?=\n {4}at |$)/g
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g
const HIDDEN = "[hidden]"

// Reads a whole line of log just before it is written. A list of the places where a secret can be would miss
// the next one (SEC5).
export function maskSecrets(line: string): string {
	const withoutEmails = line.replace(EMAIL, HIDDEN)
	try {
		const masked = JSON.stringify(
			JSON.parse(withoutEmails, (key, value) => {
				if (SECRET_KEY.test(key)) return HIDDEN
				return typeof value === "string"
					? value.replace(QUERY_VALUES, `$1${HIDDEN}`)
					: value
			}),
		)
		return line.endsWith("\n") ? `${masked}\n` : masked
	} catch {
		return withoutEmails
	}
}
