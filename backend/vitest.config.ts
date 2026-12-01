import { defineConfig } from 'vitest/config'

export default defineConfig({
	test: {
		include: ['**/*.test.ts'],
		setupFiles: ['vitest.setup.ts'],
		hookTimeout: 120_000,
		testTimeout: 20_000,
	},
})
