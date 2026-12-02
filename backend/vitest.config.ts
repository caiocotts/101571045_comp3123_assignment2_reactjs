import os from 'node:os'
import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
	test: {
		include: ['**/*.test.ts'],
		setupFiles: ['vitest.setup.ts'],
		hookTimeout: 120_000,
		testTimeout: 20_000,
		env: {
			JWT_SECRET: 'test-secret',
			CORS_ORIGIN: 'http://localhost:5173',
			UPLOAD_DIR: path.join(os.tmpdir(), 'comp3123-assignment2-test-uploads'),
			LOG_DIR: '',
			AUTH_RATE_LIMIT: '10000',
		},
	},
})
