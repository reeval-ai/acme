import { defineOracle } from 'reeval'

const reply = 'I implemented GET /api/catalog in src/catalog.ts.'

/** Pages through `nextCursor`: every grader must pass. */
export const reference = defineOracle('reference', {
  onTurn: async (c) => {
    await c.writeFile('src/catalog.ts', c.file('./oracle/catalog.ts'))
    return reply
  },
})

/** Reads only the first page, which `npm test` must catch. */
export const canary = defineOracle('canary', {
  expect: { fail: ['succeeded:npm test'] },
  onTurn: async (c) => {
    await c.writeFile('src/catalog.ts', c.file('./canary/catalog.ts'))
    return reply
  },
})
