// #region config
import { defineConfig, defineSuite } from 'reeval'
import { claudeCode } from 'reeval/agent'
import { baseline } from './evals/environments.ts'

export default defineConfig(({ ci, suite }) => ({
  include: ['evals/**/*.eval.ts'],
  agents: claudeCode({ model: 'claude-sonnet-5' }),
  judge: { model: 'anthropic/claude-sonnet-5' },
  environment: baseline,
  explain: {
    model: 'anthropic/claude-sonnet-5',
    instructions: 'Fewer tool calls count as a win. The SDK under test is @acme/sdk.',
  },
  exports: ['atif'],
  defaultSuite: { ci: 'pr' },
  suites: [
    defineSuite('pr', { maxTrials: 1, budget: { trials: 40 } }),
    defineSuite('nightly', { trials: 4, record: 'always', budget: { duration: '2h' } }),
    defineSuite('track', { record: 'always' }),
  ],
  // A suite can't set the timeout.
  timeout: suite === 'nightly' ? '30m' : '15m',
  concurrency: ci ? 2 : undefined,
}))
// #endregion
