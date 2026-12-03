import { defineOracle } from 'reeval'

/** Writes the failing test on turn 1 and the fix on turn 2: every grader must pass. */
export const reference = defineOracle('reference', {
  onTurn: async (c) => {
    if (c.turn === 1) {
      await c.writeFile('test/declined.test.ts', c.file('./oracle/declined.test.ts'))
      return 'Added test/declined.test.ts. It fails: checkout is not implemented yet.'
    }
    await c.writeFile('src/checkout.ts', c.file('../checkout-route/oracle/checkout.ts'))
    return 'Implemented checkout in src/checkout.ts. The declined test passes.'
  },
})

/** Writes the fix on turn 1 and never writes the test, which `hasFile` must catch. */
export const canary = defineOracle('canary', {
  expect: { fail: ['has-file:test/declined.test.ts'] },
  onTurn: async (c) => {
    if (c.turn === 1)
      await c.writeFile('src/checkout.ts', c.file('../checkout-route/oracle/checkout.ts'))
    return 'Implemented checkout in src/checkout.ts.'
  },
})
