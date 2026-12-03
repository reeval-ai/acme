// #region checkout-oracles
import { defineOracle } from 'reeval'
import { fakeFile } from '../agents.ts'

const reply = 'I implemented POST /api/checkout in src/checkout.ts.'

/** Writes the right `src/checkout.ts`: every grader must pass. */
export const reference = defineOracle('reference', {
  onTurn: async (c) => {
    await c.writeFile('src/checkout.ts', fakeFile('checkout-route/src/checkout.ts'))
    return reply
  },
})

/** Passes the idempotency key as a second argument, which `npm test` must catch. */
export const keyAsOption = defineOracle('key-as-option', {
  expect: { fail: ['succeeded:npm test'] },
  onTurn: async (c) => {
    await c.writeFile('src/checkout.ts', fakeFile('checkout-route-canary/src/checkout.ts'))
    return reply
  },
})

/** Passes `npm test`, then answers 500 for any Acme error it has no case for. */
export const unknownErrorTo500 = defineOracle('unknown-error-to-500', {
  expect: { fail: ['checkout-contract'] },
  onTurn: async (c) => {
    await c.writeFile('src/checkout.ts', c.file('./canary/checkout.ts'))
    return reply
  },
})
// #endregion
