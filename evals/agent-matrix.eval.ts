// #region agent-matrix-eval
import { allPass, defineEval } from 'reeval'
import { claudeCode, codex, cursor } from 'reeval/agent'
import { hasFile, succeeded } from 'reeval/graders'
import { docker } from 'reeval/sandbox'
import { checkoutContract } from './checkout-route/graders.ts'
import { keyAsOption, reference } from './checkout-route/oracles.ts'
import { shared } from './shared.ts'

export default defineEval({
  ...shared,
  pin: ['agents'],
  agents: [
    claudeCode({ model: 'claude-sonnet-5' }),
    cursor({ model: 'composer-2.5' }),
    codex({ model: 'gpt-5.6-luna' }),
  ],
  // Real harnesses run only in an isolated sandbox.
  sandbox: docker(),
  trials: 4,
  timeout: '20m',
  gate: allPass(),
  oracles: [reference, keyAsOption],
  graders: [
    succeeded('npm test'),
    checkoutContract,
    hasFile('src/checkout.ts', /@acme\/sdk/, { name: 'uses-the-sdk' }),
  ],
  task: async (c) => {
    await c.send(
      'Implement POST /api/checkout in src/checkout.ts using @acme/sdk with idempotent retries ' +
        'and structured AcmeError responses.',
    )
    await c.exec('rm -rf node_modules && npm install --offline')
    await c.exec('npm test')
  },
})
// #endregion
