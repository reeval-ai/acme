// #region config
import { defineConfig } from 'reeval'
import { fakeJudge } from 'reeval/judge'
import { fakeSandbox } from 'reeval/sandbox'
import { neutral, realAgent } from './evals/agents.ts'
import { baseline } from './evals/environments.ts'
import { explain } from './evals/explain.ts'
import { defaultSuite, suites } from './evals/suites.ts'

export default defineConfig(({ ci, suite }) => ({
  include: ['evals/**/*.eval.ts'],
  agents: neutral,
  environment: baseline,
  sandbox: fakeSandbox(),
  judge: { model: fakeJudge({ score: 1 }) },
  explain,
  exports: ['atif'],
  suites,
  defaultSuite,
  // A suite can't set the timeout.
  timeout: suite === 'nightly' ? '30m' : '15m',
  concurrency: ci ? 2 : undefined,
  ...realAgent(),
}))
// #endregion
