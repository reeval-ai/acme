import { defineEval } from 'reeval'
import { judge, notInDiff, succeeded } from 'reeval/graders'
import { baseline } from './environments.ts'

export default defineEval({
  environment: baseline,
  trials: 10,
  graders: [
    succeeded('npm test'),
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
