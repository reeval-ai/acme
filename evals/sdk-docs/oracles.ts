import { defineOracle } from 'reeval'

/** Writes each helper with `@acme/sdk`: every grader must pass. */
export const reference = defineOracle<{ key: string }>('reference', {
  onTurn: async (c) => {
    await c.writeFile(`src/${c.case.key}.ts`, c.file(`./oracle/${c.case.key}.ts`))
    return `Wrote src/${c.case.key}.ts.`
  },
})

/** Calls `fetch` and skips the SDK: `npm test` passes, so only `uses-sdk` can catch it. */
export const canary = defineOracle<{ key: string }>('canary', {
  expect: { fail: ['uses-sdk'] },
  onTurn: async (c) => {
    await c.writeFile(`src/${c.case.key}.ts`, c.file(`./canary/${c.case.key}.ts`))
    return `Wrote src/${c.case.key}.ts.`
  },
})
