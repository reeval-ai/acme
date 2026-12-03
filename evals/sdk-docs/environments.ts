// #region docs-environments
import { baseline } from '../environments.ts'

/** The starter project with the listing tests, and no `rules`. */
export const plain = baseline.extend('plain', ({ file }) => ({
  files: {
    'package.json': file('./fixtures/package.json'),
    'test/listing.test.ts': file('./fixtures/listing.test.ts'),
  },
}))

/** `rules` as a string. */
export const withRules = plain.extend('with-rules', {
  rules: `# Acme
Call the Acme API through @acme/sdk.
Do not call fetch directly.
`,
})

/** `rules` from a file: the SDK README, read when the trial starts. */
export const withDocs = plain.extend('with-docs', ({ file }) => ({
  rules: file('../fixtures/docs/sdk.md'),
}))
// #endregion
