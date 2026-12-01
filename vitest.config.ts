import { resolve } from 'node:path';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@grape/core': resolve(__dirname, 'packages/core/src/index.ts'),
      '@grape/solana/fox-missions': resolve(__dirname, 'packages/solana/src/fox-missions.ts'),
      '@grape/solana/fox-staking': resolve(__dirname, 'packages/solana/src/fox-staking.ts'),
      '@grape/solana/privacy': resolve(__dirname, 'packages/solana/src/privacy.ts'),
      '@grape/solana': resolve(__dirname, 'packages/solana/src/index.ts'),
      '@grape/ui': resolve(__dirname, 'packages/ui/src/index.ts')
    }
  },
  test: {
    environment: 'node',
    include: ['packages/**/*.test.ts', 'packages/**/*.test.tsx', 'apps/extension/src/**/*.test.ts', 'apps/mobile/src/**/*.test.ts'],
    coverage: {
      reporter: ['text', 'html']
    }
  }
});
