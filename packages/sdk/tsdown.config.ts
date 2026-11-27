import { defineConfig, type UserConfig } from 'tsdown'

function sdk(outDir: string, strictArgs: boolean): UserConfig {
  return {
    entry: { index: 'src/index.ts' },
    outDir,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    outExtensions: () => ({ js: '.js', dts: '.d.ts' }),
    define: { __ACME_STRICT_ARGS__: String(strictArgs) },
    deps: { onlyBundle: ['zod'], alwaysBundle: [/.*/], dts: { alwaysBundle: [/.*/] } },
    dts: { tsconfig: 'tsconfig.build.json' },
    clean: true,
  }
}

export default defineConfig([sdk('dist', false), sdk('dist/fixed', true)])
