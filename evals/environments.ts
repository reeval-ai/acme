// #region baseline-environment
import { defineEnvironment } from 'reeval'

/**
 * The starter project with `@acme/sdk` 2.0.0 and the emulator in `vendor/`, installed.
 * `pnpm evals:artifacts` writes `evals/vendor/` first.
 */
export const baseline = defineEnvironment('baseline', ({ directory }) => ({
  files: {
    ...directory('./fixtures/starter'),
    // directory() leaves out dist/ by default, and dist/ is the whole package here.
    ...directory('./vendor/acme-sdk', { into: 'vendor/acme-sdk', defaultIgnores: false }),
    ...directory('./vendor/acme-server', { into: 'vendor/acme-server', defaultIgnores: false }),
    '.gitignore': 'node_modules/\n',
  },
  setup: ['npm install --offline'],
}))
// #endregion

/** The baseline with `@acme/sdk` 2.1.0, which refuses a second argument to `orders.create`. */
export const withSdkFix = baseline.extend('with-sdk-fix', ({ directory }) => ({
  files: directory('./vendor/acme-sdk-fixed', { into: 'vendor/acme-sdk', defaultIgnores: false }),
}))

export { cliEnv, mcpEnv } from './surfaces.ts'
