import path from 'node:path'
import {defineConfig} from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      'server-only': path.resolve(__dirname, 'src/lib/account/server-only-stub.ts'),
    },
  },
  test: {
    include: ['src/lib/account/**/*.test.ts'],
    environment: 'node',
    coverage: {
      include: ['src/lib/account/**/*.ts'],
      exclude: ['src/lib/account/**/*.test.ts', 'src/lib/account/testing.ts', 'src/lib/account/server-only-stub.ts', 'src/lib/account/index.server.ts', 'src/lib/account/page.server.ts'],
      thresholds: {lines: 95, functions: 95, branches: 90, statements: 95},
    },
  },
})
