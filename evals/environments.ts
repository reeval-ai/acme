// #region starter-environment
import { defineEnvironment } from 'reeval'

/** The starter project, with `@acme/sdk` 2.0.0 installed. */
export const starter = defineEnvironment('starter', ({ directory }) => ({
  files: {
    ...directory('./fixtures/starter'),
    // directory() leaves out dist/ by default, and dist/ is the whole package here.
    ...directory('./vendor/acme-sdk', { into: 'vendor/acme-sdk', defaultIgnores: false }),
    '.gitignore': 'node_modules/\n',
  },
  setup: ['npm install --offline'],
}))
// #endregion

/** `starter` with `@acme/sdk` 2.1.0, which refuses a second argument to `orders.create`. */
export const withSdkFix = starter.extend('with-sdk-fix', ({ directory }) => ({
  files: directory('./vendor/acme-sdk-fixed', { into: 'vendor/acme-sdk', defaultIgnores: false }),
}))

export { acmeCli, acmeMcp, cliEnv, mcpEnv } from './surfaces.ts'
