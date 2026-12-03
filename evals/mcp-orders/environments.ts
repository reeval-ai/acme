// #region mcp-environments
import { cliEnv } from '../environments.ts'

/** `cliEnv` plus the `acme` MCP server, which serves its own fresh seed data. */
export const withAcmeMcp = cliEnv.extend('with-acme-mcp', ({ file, directory, mcp }) => ({
  files: {
    'mcp/acme.mjs': file('../fixtures/mcp/acme.mjs'),
    ...directory('../vendor/acme-mcp', { into: 'vendor/acme-mcp', defaultIgnores: false }),
  },
  mcp: { acme: mcp.stdio('node', ['mcp/acme.mjs']) },
  traits: { surface: 'mcp' },
}))
// #endregion
