// #region surface-environments
import { defineEnvironment } from 'reeval'

/**
 * A project with the `acme` CLI and `acme-server` installed in `node_modules`: run them with
 * `npx acme` and `npx acme-server`. Nothing serves until the eval starts the server, and the eval
 * gives `ACME_BASE_URL` and `ACME_API_KEY`: reeval refuses a literal `*_KEY` in `env`.
 */
export const cliEnv = defineEnvironment('acme-cli', ({ directory }) => ({
  files: {
    ...directory('./fixtures/cli'),
    ...directory('./vendor/acme-cli', { into: 'vendor/acme-cli', defaultIgnores: false }),
    ...directory('./vendor/acme-server', { into: 'vendor/acme-server', defaultIgnores: false }),
    '.gitignore': 'node_modules/\n',
  },
  setup: ['npm install --offline'],
  traits: { surface: 'cli' },
}))

/** An empty project, and the acme MCP server `acme`, which serves its own fresh seed data. */
export const mcpEnv = defineEnvironment('acme-mcp', ({ directory, file, mcp }) => ({
  files: {
    'mcp/acme.mjs': file('./fixtures/mcp/acme.mjs'),
    ...directory('./vendor/acme-mcp', { into: 'vendor/acme-mcp', defaultIgnores: false }),
    ...directory('./vendor/acme-server', { into: 'vendor/acme-server', defaultIgnores: false }),
  },
  mcp: { acme: mcp.stdio('node', ['mcp/acme.mjs']) },
  traits: { surface: 'mcp' },
}))
// #endregion
