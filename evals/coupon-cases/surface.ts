import type { TrialContext } from 'reeval'
import { ACME_BASE_URL } from '../acme-api.ts'
import { cliEnv } from '../environments.ts'

/**
 * Returns the sentence that tells the agent to use the cell's surface. A CLI cell names the CLI,
 * the base URL and a new key.
 */
export function useSurface(c: TrialContext): string {
  if (c.trial.cell.environment !== cliEnv.name) return 'Use the acme MCP server.'
  return (
    `Use the acme CLI (npx acme) with ACME_BASE_URL=${ACME_BASE_URL} ` +
    `and ACME_API_KEY=acme_test_${crypto.randomUUID()}.`
  )
}
