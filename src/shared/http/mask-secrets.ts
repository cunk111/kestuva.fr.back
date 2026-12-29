const SECRET_KEY = /password|token|secret|cookie|authorization/i
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g
const HIDDEN = "[hidden]"

// Reads a whole line of log just before it is written. A list of the places where a secret can be would miss
// the next one (SEC5).
export function maskSecrets(line: string): string {
	const withoutEmails = line.replace(EMAIL, HIDDEN)
	try {
		const masked = JSON.stringify(
			JSON.parse(withoutEmails, (key, value) =>
				SECRET_KEY.test(key) ? HIDDEN : value,
			),
		)
		return line.endsWith("\n") ? `${masked}\n` : masked
	} catch {
		return withoutEmails
	}
}
