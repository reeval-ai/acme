// #region mcp-orders-eval
import { allPass, defineEval } from 'reeval'
import { calledMcp, hasFile } from 'reeval/graders'
import { acmeCli } from './environments.ts'
import { withAcmeMcp } from './mcp-orders/environments.ts'
// #docs-hide
import { canary, reference } from './mcp-orders/oracles.ts'

export default defineEval({
  compare: { baseline: acmeCli, variants: [withAcmeMcp] },
  trials: 4,
  gate: allPass(),
  // #docs-hide
  oracles: [reference, canary],
  graders: [
    // The baseline has no server to call, so weight: 0 records the call without scoring it.
    calledMcp('acme', 'checkout', { weight: 0 }),
    hasFile('order.json', /"totalCents":\s*10620\b/, { name: 'order-total' }),
  ],
  task: async (c) => {
    await c.send(
      'Buy 2 of the cheapest in-stock audio product with the coupon WELCOME10 and the payment ' +
        'token tok_ok. Then write order.json with the order id as "id" and the total in cents ' +
        `as "totalCents". The shop API is at https://acme-api.invertase.workers.dev and the API key is ` +
        `acme_test_${crypto.randomUUID()}.`,
    )
  },
})
// #endregion
