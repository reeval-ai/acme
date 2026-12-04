import { defineEnvironment } from 'reeval'

// #region cli-environment
/** A project with the `acme` CLI installed in `node_modules`. */
export const cliEnv = defineEnvironment('acme-cli', ({ directory }) => ({
  files: {
    ...directory('./fixtures/cli'),
    ...directory('./vendor/acme-cli', { into: 'vendor/acme-cli', defaultIgnores: false }),
    '.gitignore': 'node_modules/\n',
  },
  setup: ['npm install --offline'],
  traits: { surface: 'cli' },
}))
// #endregion

// #region mcp-environment
/** An environment with only the acme MCP server, as `acme`. */
export const acmeMcp = defineEnvironment('acme-mcp-server', ({ file, mcp }) => ({
  files: { 'mcp/acme.mjs': file('./vendor/acme-mcp.mjs') },
  mcp: { acme: mcp.stdio('node', ['mcp/acme.mjs']) },
}))
// #endregion

/** `acmeMcp`, as the MCP surface of the coupon cases. */
export const mcpEnv = acmeMcp.extend('acme-mcp', { traits: { surface: 'mcp' } })
