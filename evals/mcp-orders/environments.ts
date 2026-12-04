// #region mcp-environments
import { cliEnv } from '../environments.ts'

/** `cliEnv` plus the `acme` MCP server. */
export const withAcmeMcp = cliEnv.extend('with-acme-mcp', ({ file, mcp }) => ({
  files: { 'mcp/acme.mjs': file('../vendor/acme-mcp.mjs') },
  mcp: { acme: mcp.stdio('node', ['mcp/acme.mjs']) },
}))
// #endregion
