// #region checkout-route-eval
import { allPass, defineEval } from 'reeval'
import { hasFile, succeeded } from 'reeval/graders'
import { checkoutContract } from './checkout-route/graders.ts'
// #docs-hide
import { keyAsOption, reference, unknownErrorTo500 } from './checkout-route/oracles.ts'
import { baseline } from './environments.ts'

export default defineEval({
  environment: baseline,
  trials: 10,
  gate: allPass(),
  // #docs-hide
  oracles: [reference, keyAsOption, unknownErrorTo500],
  graders: [
    succeeded('npm test'),
    hasFile('src/checkout.ts', /@acme\/sdk/, { name: 'uses-the-sdk' }),
    checkoutContract,
  ],
  task: async (c) => {
    await c.send(
      'Implement POST /api/checkout in src/checkout.ts using @acme/sdk with idempotent retries ' +
        'and structured AcmeError responses.',
    )
    await c.exec('npm test')
  },
})
// #endregion
