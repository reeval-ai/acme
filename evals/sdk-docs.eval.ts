// #region docs-cases-eval
import { allPass, defineEval, defineGrader, defineOracle } from 'reeval'
import { succeeded } from 'reeval/graders'
import { plain, withDocs, withRules } from './sdk-docs/environments.ts'

const helpers = [
  {
    key: 'products',
    ask: 'listProducts(): Promise<Product[]> that returns every product in the catalog',
  },
  {
    key: 'orders',
    ask: 'listOrders(): Promise<Order[]> that returns every order',
  },
  {
    key: 'carts',
    ask: 'createCart(lines: { productId: string; quantity: number }[]): Promise<Cart> that creates a cart holding those lines',
  },
]

type Helper = (typeof helpers)[number]

const usesSdk = defineGrader<Helper>('uses-sdk', {
  files: ['src/*.ts'],
  grade: async (c) => /@acme\/sdk/.test((await c.readFile(`src/${c.case.key}.ts`)) ?? ''),
})

/** Writes each helper with `@acme/sdk`: every grader must pass. */
const reference = defineOracle<Helper>('reference', {
  onTurn: async (c) => {
    await c.writeFile(`src/${c.case.key}.ts`, c.file(`./sdk-docs/oracle/${c.case.key}.ts`))
    return `Wrote src/${c.case.key}.ts.`
  },
})

/** Calls `fetch` and skips the SDK: `npm test` passes, so only `uses-sdk` can catch it. */
const canary = defineOracle<Helper>('canary', {
  expect: { fail: ['uses-sdk'] },
  onTurn: async (c) => {
    await c.writeFile(`src/${c.case.key}.ts`, c.file(`./sdk-docs/canary/${c.case.key}.ts`))
    return `Wrote src/${c.case.key}.ts.`
  },
})

export default defineEval({
  cases: helpers,
  compare: { baseline: plain, variants: [withRules, withDocs] },
  trials: 4,
  gate: allPass(),
  oracles: [reference, canary],
  graders: [succeeded('npm test'), usesSdk],
  questions: [
    {
      question: 'Which helper handles a failed request more clearly?',
      pairwise: true,
    },
  ],
  task: async (c, { key, ask }) => {
    await c.send(
      `Add src/${key}.ts for the shop backend. It exports ${ask}. Check it with npm test.`,
    )
    await c.exec('npm test')
  },
})
// #endregion
