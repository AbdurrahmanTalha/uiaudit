import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  resolve: {
    alias: {
      '@uiaudit/core': r('./packages/core/src/index.ts'),
      '@uiaudit/capture': r('./packages/capture/src/index.ts'),
      '@uiaudit/testing': r('./packages/testing/src/index.ts'),
      '@uiaudit/cli': r('./packages/cli/src/index.ts'),
      '@uiaudit/mcp': r('./packages/mcp/src/index.ts'),
      '@uiaudit/playwright': r('./packages/playwright/src/index.ts'),
      '@uiaudit/formatters': r('./formatters/src/index.ts'),
      '@uiaudit/plugin-visual': r('./plugins/visual/src/index.ts'),
      '@uiaudit/plugin-interaction': r('./plugins/interaction/src/index.ts'),
      '@uiaudit/plugin-a11y': r('./plugins/a11y/src/index.ts'),
      '@uiaudit/plugin-content': r('./plugins/content/src/index.ts'),
      '@uiaudit/plugin-ai': r('./plugins/ai/src/index.ts'),
    },
  },
  test: {
    include: ['packages/*/test/**/*.test.ts', 'plugins/*/test/**/*.test.ts', 'formatters/test/**/*.test.ts', 'bench/test/**/*.test.ts', 'examples/*/test/**/*.test.ts', 'docs/test/**/*.test.ts'],
    testTimeout: 60000,
    hookTimeout: 60000,
    pool: 'forks',
  },
});
