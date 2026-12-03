// #region cli-orders-eval
import { allPass, defineEval, EvalError, shellCommands } from 'reeval'
import { observed, ran } from 'reeval/graders'
import { orders } from './cli-orders/environments.ts'
import { canary, reference } from './cli-orders/oracles.ts'

const apiKey = 'acme_test_cli_orders'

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
    if ((await c.exec('jq --version')).exitCode !== 0) {
      throw new EvalError({ reason: 'the image has no jq' })
    }
    await c.serve('npx acme-server', 8787)

    await c.send(
      'The acme CLI is installed in this project, and acme-server is running. ' +
        `Use ACME_API_KEY=${apiKey}. ` +
        'Write out-of-stock.sh, a bash script that prints how many products are out of stock, ' +
        'with `npx acme products list --json` and jq.',
    )

    const script = await c.exec('bash out-of-stock.sh', { env: { ACME_API_KEY: apiKey } })
    c.observe('count', script.stdout.trim())
    c.observe('acme-runs', shellCommands(c).filter((r) => r.program === 'acme').length)
  },
})
// #endregion
