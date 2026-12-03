// #region mcp-orders-eval
import { allPass, defineEval, defineOracle } from 'reeval'
import { calledMcp, observed } from 'reeval/graders'
import { cliEnv } from './environments.ts'
import { withAcmeMcp } from './mcp-orders/environments.ts'

const ORDER = { id: 'order_0003', totalCents: 10620 }

/** The reply of a correct checkout, for the reference and the canary. */
const reply = (totalCents: number) =>
  `I bought 2 Bluetooth Speakers with WELCOME10.\norder ${ORDER.id}, total ${totalCents} cents`

/** Replies the exact order id and total. */
const reference = defineOracle('reference', { onTurn: () => reply(ORDER.totalCents) })

/** Replies the total before `WELCOME10`, which `observed:order` must catch. */
const canary = defineOracle('canary', {
  expect: { fail: ['observed:order'] },
  onTurn: () => reply(11800),
})

export default defineEval({
  compare: { baseline: cliEnv, variants: [withAcmeMcp] },
  trials: 4,
  gate: allPass(),
  oracles: [reference, canary],
  graders: [
    calledMcp('acme', 'checkout', { weight: 0 }),
    observed<{ id: string; totalCents: number }>(
      'order',
      (order) => order.id === ORDER.id && order.totalCents === ORDER.totalCents,
    ),
  ],
  task: async (c) => {
    const server = await c.serve('npx acme-server')
    const turn = await c.send(
      'Buy 2 of the cheapest in-stock audio product with the coupon WELCOME10 and the payment ' +
        'token tok_ok. End your reply with a line like: order <id>, total <cents> cents. ' +
        `The shop API is at http://127.0.0.1:${server.port} and the API key is acme_test_eval.`,
    )
    const last = /^order (order_\d+), total (\d[\d,]*) cents\s*$/im.exec(turn.text)
    c.observe('order', {
      id: last?.[1] ?? null,
      totalCents: last?.[2] ? Number(last[2].replaceAll(',', '')) : null,
    })
  },
})
// #endregion
