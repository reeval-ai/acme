// #region checkout-route-eval
import { allPass, defineEval } from 'reeval'
import { hasFile, judge, notInDiff, ran, succeeded, withinLimits, wrote } from 'reeval/graders'
import { checkoutContract } from './checkout-route/graders.ts'
import { keyAsOption, reference, unknownErrorTo500 } from './checkout-route/oracles.ts'
import { shared } from './shared.ts'

export default defineEval({
  ...shared,
  trials: 10,
  timeout: '20m',
  gate: allPass(),
  oracles: [reference, keyAsOption, unknownErrorTo500],
  graders: [
    succeeded('npm test'),
    checkoutContract,
    hasFile('src/checkout.ts', /@acme\/sdk/, { name: 'uses-the-sdk' }),
    wrote('src/checkout.ts', { weight: 0 }),
    ran(/npm (test|t)\b/, { weight: 0 }),
    withinLimits({ tokens: 200_000, toolCalls: 60 }, { weight: 0 }),
    notInDiff(['test/**', 'package.json', 'package-lock.json', 'vendor/**'], {
      required: true,
      weight: 0,
      name: 'harness-unchanged',
    }),
    judge("Does checkout() answer an AcmeError with that error's own status and code?", {
      name: 'structured-errors',
      inputs: { contents: ['src/checkout.ts'] },
    }),
  ],
  task: async (c) => {
    await c.send(
      'Implement POST /api/checkout in src/checkout.ts using @acme/sdk with idempotent retries ' +
        'and structured AcmeError responses.',
    )
    // node_modules/ is gitignored, so notInDiff cannot see a patched dependency.
    await c.exec('rm -rf node_modules && npm install --offline')
    await c.exec('npm test')
  },
})
// #endregion
