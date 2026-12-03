// #region config
import { defineConfig } from 'reeval'
import { claudeCode } from 'reeval/agent'
import { baseline } from './evals/environments.ts'
import { explain } from './evals/explain.ts'
import { defaultSuite, suites } from './evals/suites.ts'

export default defineConfig(({ ci, suite }) => ({
  include: ['evals/**/*.eval.ts'],
  agents: claudeCode({ model: 'claude-sonnet-5' }),
  judge: { model: 'anthropic/claude-sonnet-5' },
  environment: baseline,
  explain,
  exports: ['atif'],
  suites,
  defaultSuite,
  // A suite can't set the timeout.
  timeout: suite === 'nightly' ? '30m' : '15m',
  concurrency: ci ? 2 : undefined,
}))
// #endregion
