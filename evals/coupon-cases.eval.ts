// #region coupon-cases-eval
import { allPass, defineEval } from 'reeval'
import { judge } from 'reeval/graders'
import { exactTotal } from './coupon-cases/graders.ts'
// #docs-hide
import { canary, reference } from './coupon-cases/oracles.ts'
import { cliEnv, mcpEnv } from './environments.ts'

/** One coupon order, the total the agent must reply, and the surfaces it runs on. */
export type CouponCase = {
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

export default defineEval({
  environment: [cliEnv, mcpEnv],
  cases,
  where: ({ case: item, environment }) =>
    item.surfaces.some((surface) => surface === environment.traits.surface),
  gate: allPass(),
  // #docs-hide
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
    const surface =
      c.trial.cell.environment === cliEnv.name
        ? 'Use the acme CLI (npx acme) with ACME_BASE_URL=https://acme-api.invertase.workers.dev ' +
          `and ACME_API_KEY=acme_test_${crypto.randomUUID()}.`
        : 'Use the acme MCP server.'
    await c.send(`${order} ${surface}`)
  },
})
// #endregion
