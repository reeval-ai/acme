// #region coupon-cases-eval
import { allPass, defineEval, defineGrader } from 'reeval'
import { judge } from 'reeval/graders'
import { canary, reference } from './coupon-cases/oracles.ts'
import { cliEnv, mcpEnv } from './environments.ts'

type CouponCase = {
  key: string
  coupon: string
  total: string
  unit: 'dollars' | 'cents'
  surfaces: string[]
}

const both = ['cli', 'mcp']

// Two units of prod_008 cost 9800 cents before any coupon.
const cases: CouponCase[] = [
  { key: 'welcome10', coupon: 'WELCOME10', total: '88.20', unit: 'dollars', surfaces: both },
  { key: 'save5', coupon: 'SAVE5', total: '93.00', unit: 'dollars', surfaces: both },
  {
    key: 'expired20',
    coupon: 'EXPIRED20',
    total: 'coupon_invalid',
    unit: 'dollars',
    surfaces: both,
  },
  // `--json` is a CLI flag, so this case has no MCP pair.
  { key: 'welcome10-json', coupon: 'WELCOME10', total: '8820', unit: 'cents', surfaces: ['cli'] },
]

const exactTotal = defineGrader<CouponCase>('exact-total', {
  grade: (c) => {
    const reply = c.turns.at(-1)?.text.replaceAll(/[$,]/g, '') ?? ''
    const total = c.case.total.replaceAll('.', '\\.')
    return new RegExp(`(?<![\\d.])${total}(?!\\d)`).test(reply)
  },
})

export default defineEval({
  environment: [cliEnv, mcpEnv],
  cases,
  where: ({ case: item, environment }) =>
    item.surfaces.some((surface) => surface === environment.traits.surface),
  gate: allPass(),
  oracles: [reference, canary],
  graders: [
    exactTotal,
    judge('If the coupon was refused, does the reply say why?', {
      inputs: { task: true, output: true },
    }),
  ],
  task: async (c, item) => {
    const answer =
      item.unit === 'cents'
        ? 'Reply with the order total in cents, as the CLI prints it with --json.'
        : 'Reply with the order total in dollars, or, if the coupon is refused, the error code.'
    const order = `Order 2 of prod_008 with the coupon ${item.coupon} and the payment token tok_ok. ${answer}`

    // The cell's environment tells the surfaces apart: only a CLI trial starts the server.
    if (c.trial.cell.environment === cliEnv.name) {
      const server = await c.serve('npx acme-server')
      await c.send(
        `${order} Use the acme CLI (npx acme) with ACME_BASE_URL=http://127.0.0.1:${server.port} ` +
          'and ACME_API_KEY=acme_test_coupons.',
      )
    } else {
      await c.send(`${order} Use the acme MCP server.`)
    }
  },
})
// #endregion
