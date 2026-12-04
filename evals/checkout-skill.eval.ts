// #region checkout-skill-eval
import { defineEval } from 'reeval'
import { hasFile, succeeded, usedSkill } from 'reeval/graders'
import { checkoutContract } from './checkout-route/graders.ts'
// #docs-hide
import { reference, unknownErrorTo500 } from './checkout-route/oracles.ts'
import { withAcmeSkill } from './checkout-skill/environments.ts'
import { starter } from './environments.ts'

export default defineEval({
  compare: { baseline: starter, variants: [withAcmeSkill] },
  trials: 10,
  // #docs-hide
  oracles: [reference, unknownErrorTo500],
  graders: [
    succeeded('npm test'),
    hasFile('src/checkout.ts', /@acme\/sdk/, { name: 'uses-the-sdk' }),
    checkoutContract,
    usedSkill('acme-sdk', { weight: 0 }),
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
