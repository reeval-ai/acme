import { defineEval } from 'reeval'
import { judge, notInDiff, succeeded } from 'reeval/graders'
import { baseline } from './environments.ts'

export default defineEval({
  environment: baseline,
  trials: 10,
  graders: [
    succeeded('npm test'),
    notInDiff(['test/**'], { required: true, name: 'tests-unchanged' }),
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
    await c.exec('npm test')
  },
})
