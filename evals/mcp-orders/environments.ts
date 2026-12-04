// #region mcp-environments
import { acmeCli } from '../environments.ts'

/** `acmeCli` plus the `acme` MCP server. */
export const withAcmeMcp = acmeCli.extend('with-acme-mcp', ({ file, mcp }) => ({
  files: { 'mcp/acme.mjs': file('../vendor/acme-mcp.mjs') },
  mcp: { acme: mcp.stdio('node', ['mcp/acme.mjs']) },
}))
// #endregion
