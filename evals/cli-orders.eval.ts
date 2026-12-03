// #region cli-orders-eval
import { allPass, defineEval, defineOracle, EvalError, shellCommands } from 'reeval'
import { observed, ran } from 'reeval/graders'
import { orders } from './cli-orders/environments.ts'

const apiKey = 'acme_test_cli_orders'

const count = (expression: string) =>
  `#!/usr/bin/env bash\nnpx acme products list --json --limit 50 | ${expression}\n`

/** Counts the out-of-stock products. */
const reference = defineOracle('reference', {
  onTurn: async (c) => {
    await c.writeFile('out-of-stock.sh', count("jq '[.data[] | select(.stock == 0)] | length'"))
    return 'I wrote out-of-stock.sh.'
  },
})

/** Counts every product. */
const canary = defineOracle('canary', {
  expect: { fail: ['observed:count'] },
  onTurn: async (c) => {
    await c.writeFile('out-of-stock.sh', count("jq '.data | length'"))
    return 'I wrote out-of-stock.sh.'
  },
})

export default defineEval({
  environment: orders,
  gate: allPass(),
  oracles: [reference, canary],
  graders: [
    observed('count', (out) => out === '2'),
    // weight: 0 records the grade without scoring it: an oracle makes no tool calls, so it cannot pass this.
    ran({ program: 'acme' }, { weight: 0 }),
  ],
  task: async (c) => {
    const server = await c.serve('npx acme-server')
    const baseUrl = `http://127.0.0.1:${server.port}`
    const env = { ACME_BASE_URL: baseUrl, ACME_API_KEY: apiKey }

    const probe = `fetch('${baseUrl}/health').then((r) => process.exit(r.ok ? 0 : 1))`
    if ((await c.exec(`node -e "${probe}"`)).exitCode !== 0) {
      throw new EvalError({ reason: 'acme-server did not answer /health' })
    }

    await c.send(
      `The acme CLI is installed in this project, and the server is at ${baseUrl}. ` +
        `Use ACME_BASE_URL=${baseUrl} and ACME_API_KEY=${apiKey}. ` +
        'Write out-of-stock.sh, a bash script that prints how many products are out of stock, ' +
        'with `npx acme products list --json` and jq.',
    )

    c.observe('count', (await c.exec('bash out-of-stock.sh', { env })).stdout.trim())
    c.observe('acme-runs', shellCommands(c).filter((r) => r.program === 'acme').length)
  },
})
// #endregion
