import { defineConfig } from "vitest/config"

export default defineConfig({
	test: {
		include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
		coverage: {
			provider: "v8",
			include: ["src/**/*.ts", "scripts/**/*.ts"],
			// main.ts only plugs the parts together. The CI starts it in its image.
			exclude: ["**/*.test.ts", "**/testing/**", "src/main.ts"],
			// The constitution asks it of domain/ and application/ (T6). Here it holds for everything.
			thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
		},
	},
})
