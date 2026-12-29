import { defineConfig } from "vitest/config"

export default defineConfig({
	test: {
		include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
		// Testcontainers would start one more container to remove the others, which Podman refuses. Each
		// test file stops its own.
		env: { TESTCONTAINERS_RYUK_DISABLED: "true" },
		coverage: {
			provider: "v8",
			include: ["src/**/*.ts", "scripts/**/*.ts"],
			exclude: [
				"**/*.test.ts",
				"**/testing/**",
				// They only plug the parts together. The CI starts the first in its image, and the tests of the
				// others run them in another process.
				"src/main.ts",
				"src/commands/**",
				// Descriptions of tables, whose functions only drizzle-kit calls. The tests use the real tables.
				"**/tables.ts",
			],
			// The constitution asks it of domain/ and application/ (T6). Here it holds for everything.
			thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
		},
	},
})
