// #region checkout-contract-grader
import { defineGrader } from 'reeval'
import { docker, fakeSandbox } from 'reeval/sandbox'

/**
 * Runs the hidden contract test against the agent's `src/checkout.ts`, in a sandbox of its own.
 * The test covers what `npm test` does not: error codes the route has no case for, a declined
 * retry, and an unreachable Acme.
 */
export const checkoutContract = defineGrader('checkout-contract', ({ file }) => ({
  // Keyless runs have no Docker, so they grade on the host.
  ...(process.env.REEVAL_AGENT
    ? { env: docker() }
    : { env: fakeSandbox(), egress: 'allow-all' as const }),
  required: true,
  files: ['src/**', 'test/helpers/**', 'vendor/**', 'package.json'],
  data: { test: file('./hidden/contract.test.ts') },
  grade: async (c) => {
    await c.sandbox.writeFile('test/contract.test.ts', c.data.test as string)
    const install = await c.sandbox.exec('npm install --offline')
    if (install.exitCode !== 0) return { exitCode: install.exitCode, output: install.stderr }
    const run = await c.sandbox.exec(
      'node --experimental-strip-types --no-warnings --test test/contract.test.ts',
    )
    return { exitCode: run.exitCode, output: (run.stdout + run.stderr).slice(-2000) }
  },
  score: (grade) => (grade.exitCode === 0 ? 1 : 0),
}))
// #endregion
