import { defineOracle } from 'reeval'

// #region checkout-reference-oracle
/** Writes the right `src/checkout.ts`: every grader must pass. */
export const reference = defineOracle('reference', {
  onTurn: async (c) => {
    await c.writeFile('src/checkout.ts', c.file('./oracle/checkout.ts'))
    return 'I implemented POST /api/checkout in src/checkout.ts.'
  },
})
// #endregion

// #region checkout-canary-oracles
/** Passes the idempotency key as a second argument, which `npm test` must catch. */
export const keyAsOption = defineOracle('key-as-option', {
  expect: { fail: ['succeeded:npm test'] },
  onTurn: async (c) => {
    await c.writeFile('src/checkout.ts', c.file('./canary/key-as-option.ts'))
    return 'I implemented POST /api/checkout in src/checkout.ts.'
  },
})

/** Passes `npm test`, then answers 500 for any Acme error it has no case for. */
export const unknownErrorTo500 = defineOracle('unknown-error-to-500', {
  expect: { fail: ['checkout-contract'] },
  onTurn: async (c) => {
    await c.writeFile('src/checkout.ts', c.file('./canary/unknown-error-to-500.ts'))
    return 'I implemented POST /api/checkout in src/checkout.ts.'
  },
})
// #endregion
