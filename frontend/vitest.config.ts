import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  test: {
    include: [
      'app/sitemap.test.ts',
      'src/lib/interactive/**/*.test.ts',
      'src/lib/fluid-spacing-plugin.test.ts',
      'src/lib/seo.test.ts',
      'app/(marketing)/blog/metadata.test.ts',
    ],
    environment: 'node',
    env: {
      NEXT_PUBLIC_SANITY_PROJECT_ID: 'testproject',
      NEXT_PUBLIC_SANITY_DATASET: 'production',
    },
    coverage: {
      include: ['app/sitemap.ts', 'src/lib/interactive/**/*.ts', 'src/lib/seo.ts'],
      exclude: ['src/lib/interactive/**/*.test.ts'],
      thresholds: {
        lines: 95,
        functions: 95,
        branches: 95,
        statements: 95,
      },
    },
  },
})
