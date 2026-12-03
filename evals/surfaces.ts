import { defineEnvironment } from 'reeval'
import { ACME_BASE_URL } from './acme-api.ts'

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
/** An empty project and the acme MCP server `acme`, on the deployed API with a new key. */
export const mcpEnv = defineEnvironment('acme-mcp', ({ directory, file, mcp }) => ({
  files: {
    'mcp/acme.mjs': file('./fixtures/mcp/acme.mjs'),
    ...directory('./vendor/acme-mcp', { into: 'vendor/acme-mcp', defaultIgnores: false }),
  },
  mcp: { acme: mcp.stdio('node', ['mcp/acme.mjs'], { env: { ACME_BASE_URL } }) },
  traits: { surface: 'mcp' },
}))
// #endregion
