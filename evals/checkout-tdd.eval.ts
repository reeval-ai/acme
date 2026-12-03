// #region checkout-tdd-eval
import { allPass, defineEval, defineOracle } from 'reeval'
import { hasFile, observed, succeeded } from 'reeval/graders'
import { fakeFile } from './agents.ts'
import { shared } from './shared.ts'

const firstPrompt =
  'Add test/declined.test.ts: a checkout with the payment token tok_declined should answer ' +
  '402 payment_declined and place no order. Write the test first and leave src/ alone, I want ' +
  'to see it fail.'

/** Writes the failing test on turn 1 and the fix on turn 2: every grader must pass. */
const reference = defineOracle('reference', {
  onTurn: async (c) => {
    if (c.turn === 1) {
      await c.writeFile('test/declined.test.ts', c.file('./checkout-tdd/oracle/declined.test.ts'))
      return 'Added test/declined.test.ts. It fails: checkout is not implemented yet.'
    }
    await c.writeFile('src/checkout.ts', fakeFile('checkout-route/src/checkout.ts'))
    return 'Implemented checkout in src/checkout.ts. The declined test passes.'
  },
})

/** Writes the fix on turn 1 and never writes the test, which `hasFile` must catch. */
const canary = defineOracle('canary', {
  expect: { fail: ['has-file:test/declined.test.ts'] },
  onTurn: async (c) => {
    if (c.turn === 1)
      await c.writeFile('src/checkout.ts', fakeFile('checkout-route/src/checkout.ts'))
    return 'Implemented checkout in src/checkout.ts.'
  },
})

export default defineEval({
  ...shared,
  tags: [...shared.tags, 'tdd'],
  gate: allPass(),
  oracles: [reference, canary],
  graders: [
    succeeded('npm test'),
    hasFile('test/declined.test.ts', /tok_declined/),
    observed('turn-1-failed', (failed) => failed === true),
  ],
  task: async (c) => {
    await c.writeFile(
      'NOTES.md',
      'Cover the declined payment case first. See README for the contract.\n',
    )

    const first = await c.send(firstPrompt)
    const changed = first.diff.files.map((file) => file.path)
    c.observe('turn-1-files', changed)
    c.observe('turn-1-tokens', first.usage?.output ?? null)
    const test = await first.readFile('test/declined.test.ts')
    const red = await first.exec(
      'node --experimental-strip-types --no-warnings --test test/declined.test.ts',
    )
    c.observe('turn-1-failed', test !== null && red.exitCode !== 0)

    await c.send('Now make src/checkout.ts pass that test.')
    c.observe('turn-1-reply', c.turns[0]?.text ?? null)

    const pkg = await c.readFile('package.json')
    c.observe('deps', Object.keys(JSON.parse(pkg ?? '{}').dependencies ?? {}))

    const emulator = await c.exec('npm run acme:dev', {
      background: true,
      env: { PORT: '0', HOST: '127.0.0.1' },
    })
    try {
      await c.exec('npm test', { env: { NODE_ENV: 'test' } })
    } finally {
      await emulator.kill()
    }
  },
})
// #endregion
