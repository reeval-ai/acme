import { defineEnvironment } from 'reeval'

// #region cli-environment
/** A project with the `acme` CLI installed in `node_modules`. */
export const acmeCli = defineEnvironment('acme-cli-project', ({ directory }) => ({
  files: { ...directory('./fixtures/cli'), '.gitignore': 'node_modules/\n' },
  setup: ['npm install --offline'],
}))
// #endregion

/** `acmeCli`, as the CLI surface of the coupon cases. */
export const cliEnv = acmeCli.extend('acme-cli', { traits: { surface: 'cli' } })

// #region mcp-environment
/** An environment with only the acme MCP server, as `acme`. */
export const acmeMcp = defineEnvironment('acme-mcp-server', ({ file, mcp }) => ({
  files: { 'mcp/acme.mjs': file('./vendor/acme-mcp.mjs') },
  mcp: { acme: mcp.stdio('node', ['mcp/acme.mjs']) },
}))
// #endregion

/** `acmeMcp`, as the MCP surface of the coupon cases. */
export const mcpEnv = acmeMcp.extend('acme-mcp', { traits: { surface: 'mcp' } })
