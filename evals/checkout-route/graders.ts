// #region checkout-contract-grader
import { defineGrader } from 'reeval'
import { docker } from 'reeval/sandbox'
import { ACME_BASE_URL } from '../acme-api.ts'

/** Runs the hidden contract test against the agent's `src/checkout.ts`, in a sandbox of its own. */
export const checkoutContract = defineGrader('checkout-contract', ({ file }) => ({
  env: docker(),
  egress: { allow: [new URL(ACME_BASE_URL).hostname] },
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
