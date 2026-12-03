import { defineOracle } from 'reeval'

/** The `order.json` of a checkout that came to `totalCents`. */
const order = (totalCents: number) =>
  `${JSON.stringify({ id: 'order_0003', totalCents }, null, 2)}\n`

const reply = 'I bought 2 Bluetooth Speakers with WELCOME10 and wrote order.json.'

/** Writes the right total: every grader must pass. */
export const reference = defineOracle('reference', {
  onTurn: async (c) => {
    await c.writeFile('order.json', order(10620))
    return reply
  },
})

/** Writes the total before `WELCOME10`, which `order-total` must catch. */
export const canary = defineOracle('canary', {
  expect: { fail: ['order-total'] },
  onTurn: async (c) => {
    await c.writeFile('order.json', order(11800))
    return reply
  },
})
