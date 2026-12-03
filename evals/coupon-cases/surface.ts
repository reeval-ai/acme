import type { TrialContext } from 'reeval'
import { cliEnv } from '../environments.ts'

/**
 * Prepares the cell's surface and returns the sentence that tells the agent to use it. A CLI cell
 * starts `acme-server` and names the CLI, the base URL and the key.
 */
export async function useSurface(c: TrialContext): Promise<string> {
  if (c.trial.cell.environment !== cliEnv.name) return 'Use the acme MCP server.'
  const server = await c.serve('npx acme-server')
  return (
    `Use the acme CLI (npx acme) with ACME_BASE_URL=http://127.0.0.1:${server.port} ` +
    'and ACME_API_KEY=acme_test_coupons.'
  )
}
