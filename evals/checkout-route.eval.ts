import { defineEval, defineOracle } from 'reeval'
import { judge, notInDiff, succeeded } from 'reeval/graders'
import { fakeFile } from './agents.ts'
import { baseline } from './environments.ts'

const reply = 'I implemented POST /api/checkout in src/checkout.ts.'

/** Writes the right `src/checkout.ts`: every grader must pass. */
const reference = defineOracle('reference', {
  onTurn: async (c) => {
    await c.writeFile('src/checkout.ts', fakeFile('checkout-route/src/checkout.ts'))
    return reply
  },
})

/** Passes the idempotency key as a second argument, which `npm test` must catch. */
const canary = defineOracle('canary', {
  expect: { fail: ['succeeded:npm test'] },
  onTurn: async (c) => {
    await c.writeFile('src/checkout.ts', fakeFile('checkout-route-canary/src/checkout.ts'))
    return reply
  },
})

export default defineEval({
  environment: baseline,
  trials: 10,
  oracles: [reference, canary],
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
