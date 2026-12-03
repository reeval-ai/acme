import { defineOracle } from 'reeval'

const script = (filter: string) =>
  `#!/usr/bin/env bash\nnpx acme products list --json --limit 50 | jq '${filter}'\n`

/** Counts the out-of-stock products: every grader must pass. */
export const reference = defineOracle('reference', {
  onTurn: async (c) => {
    await c.writeFile('out-of-stock.sh', script('[.data[] | select(.stock == 0)] | length'))
    return 'I wrote out-of-stock.sh.'
  },
})

/** Counts every product, which `observed:count` must catch. */
export const canary = defineOracle('canary', {
  expect: { fail: ['observed:count'] },
  onTurn: async (c) => {
    await c.writeFile('out-of-stock.sh', script('.data | length'))
    return 'I wrote out-of-stock.sh.'
  },
})
