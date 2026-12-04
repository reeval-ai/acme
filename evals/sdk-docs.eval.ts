// #region docs-cases-eval
import { allPass, defineEval } from 'reeval'
import { succeeded } from 'reeval/graders'
import { plain, withDocs, withRules } from './sdk-docs/environments.ts'
import { usesSdk } from './sdk-docs/graders.ts'
// #docs-hide
import { canary, reference } from './sdk-docs/oracles.ts'

const helpers = [
  { key: 'products', ask: 'listProducts(), which returns every product' },
  { key: 'orders', ask: 'listOrders(), which returns every order' },
  { key: 'carts', ask: 'createCart(lines), which makes a cart of { productId, quantity } lines' },
]

export default defineEval({
  cases: helpers,
  compare: { baseline: plain, variants: [withRules, withDocs] },
  questions: [{ question: 'Which helper handles a failed request more clearly?', pairwise: true }],
  trials: 4,
  gate: allPass(),
  // #docs-hide
  oracles: [reference, canary],
  graders: [succeeded('npm test'), usesSdk],
  task: async (c, { key, ask }) => {
    await c.send(
      `Add src/${key}.ts for the shop backend. It exports ${ask}. Check it with npm test.`,
    )
    await c.exec('npm test')
  },
})
// #endregion
