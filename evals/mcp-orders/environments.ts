// #region mcp-environments
import { ACME_BASE_URL } from '../acme-api.ts'
import { cliEnv } from '../environments.ts'

/** `cliEnv` plus the `acme` MCP server, on the deployed API with a new key. */
export const withAcmeMcp = cliEnv.extend('with-acme-mcp', ({ file, directory, mcp }) => ({
  files: {
    'mcp/acme.mjs': file('../fixtures/mcp/acme.mjs'),
    ...directory('../vendor/acme-mcp', { into: 'vendor/acme-mcp', defaultIgnores: false }),
  },
  mcp: { acme: mcp.stdio('node', ['mcp/acme.mjs'], { env: { ACME_BASE_URL } }) },
  traits: { surface: 'mcp' },
}))
// #endregion
