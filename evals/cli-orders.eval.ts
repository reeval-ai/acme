// #region cli-orders-eval
import { allPass, defineEval, EvalError, shellCommands } from 'reeval'
import { observed, ran } from 'reeval/graders'
import { orders } from './cli-orders/environments.ts'
// #docs-hide
import { canary, reference } from './cli-orders/oracles.ts'

export default defineEval({
  environment: orders,
  gate: allPass(),
  // #docs-hide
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
    const env = {
      ACME_BASE_URL: 'https://acme-api.invertase.workers.dev',
      ACME_API_KEY: `acme_test_${crypto.randomUUID()}`,
    }

    await c.send(
      'The acme CLI is installed in this project. ' +
        `Use ACME_BASE_URL=${env.ACME_BASE_URL} and ACME_API_KEY=${env.ACME_API_KEY}. ` +
        'Write out-of-stock.sh, a bash script that prints how many products are out of stock, ' +
        'with `npx acme products list --json` and jq.',
    )

    const script = await c.exec('bash out-of-stock.sh', { env })
    c.observe('count', script.stdout.trim())
    c.observe('acme-runs', shellCommands(c).filter((r) => r.program === 'acme').length)
  },
})
// #endregion
