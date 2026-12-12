import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig, mergeConfig, type ViteUserConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

const config: ViteUserConfig = mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      exclude: [...configDefaults.exclude, 'e2e/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,vue}'],
        exclude: ['src/main.ts', 'src/**/__tests__/**'],
        reporter: ['text', 'html'],
      },
    },
  }),
)

export default config
