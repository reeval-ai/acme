// #region docs-cases-eval
import { allPass, defineEval } from 'reeval'
import { succeeded } from 'reeval/graders'
import { plain, withDocs, withRules } from './sdk-docs/environments.ts'
import { usesSdk } from './sdk-docs/graders.ts'
import { canary, reference } from './sdk-docs/oracles.ts'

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
