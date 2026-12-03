import path from 'node:path'
import {defineConfig} from 'vitest/config'

export default defineConfig({
  resolve: {alias: {
    '@': path.resolve(__dirname, 'src'),
    'server-only': path.resolve(__dirname, 'src/lib/account/server-only-stub.ts'),
  }},
  test: {
    include: ['src/lib/builder/*.test.ts'],
    environment: 'node',
    testTimeout: 30_000,
    env: {NEXT_PUBLIC_SANITY_PROJECT_ID: 'testproject', NEXT_PUBLIC_SANITY_DATASET: 'production'},
    coverage: {include: ['src/lib/builder/*.ts'], reportsDirectory: 'coverage/builder'},
  },
})
