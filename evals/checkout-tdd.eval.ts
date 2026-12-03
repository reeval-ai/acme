import { allPass, defineEval } from 'reeval'
import { hasFile, observed, ran, succeeded, withinLimits, wrote } from 'reeval/graders'
import { canary, reference } from './checkout-tdd/oracles.ts'
import { tdd } from './checkout-tdd/shared.ts'

export default defineEval({
  ...tdd,
  gate: allPass(),
  oracles: [reference, canary],
  graders: [
    succeeded('npm test'),
    hasFile('test/declined.test.ts', /tok_declined/),
    observed('turn-1-failed', (failed) => failed === true),
    // #region tdd-trajectory-graders
    wrote('test/declined.test.ts'),
    // weight: 0 records the grade without scoring it: an oracle makes no tool calls, so it cannot pass these.
    ran(/npm (test|t)\b/, { weight: 0 }),
    withinLimits({ tokens: 200_000, toolCalls: 60 }, { weight: 0 }),
    // #endregion
  ],
  task: async (c) => {
    await c.writeFile('NOTES.md', 'Cover the declined payment case first.\n')

    // #region tdd-first-turn
    const first = await c.send(
      'Add test/declined.test.ts: a checkout with the payment token tok_declined should answer ' +
        '402 payment_declined and place no order. Write the test first and leave src/ alone, I want ' +
        'to see it fail.',
    )
    const changed = first.diff.files.map((file) => file.path)
    c.observe('turn-1-files', changed)
    c.observe('turn-1-tokens', first.usage?.output ?? null)
    const test = await first.readFile('test/declined.test.ts')
    const red = await first.exec(
      'node --experimental-strip-types --no-warnings --test test/declined.test.ts',
    )
    c.observe('turn-1-failed', test !== null && red.exitCode !== 0)
    // #endregion

    // #region tdd-second-turn
    await c.send('Now make src/checkout.ts pass that test.')
    c.observe('turn-1-reply', c.turns[0]?.text ?? null)
    // #endregion

    const pkg = await c.readFile('package.json')
    c.observe('deps', Object.keys(JSON.parse(pkg ?? '{}').dependencies ?? {}))

    // #region tdd-exec
    const emulator = await c.exec('npm run acme:dev', {
      background: true,
      env: { PORT: '0', HOST: '127.0.0.1' },
    })
    try {
      await c.exec('npm test', { env: { NODE_ENV: 'test' } })
    } finally {
      await emulator.kill()
    }
    // #endregion
  },
})
