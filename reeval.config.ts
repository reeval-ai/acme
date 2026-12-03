import { defineConfig } from 'reeval'
import { fakeJudge } from 'reeval/judge'
import { fakeSandbox } from 'reeval/sandbox'
import { realAgent, reference } from './evals/agents.ts'

export default defineConfig({
  include: ['evals/**/*.eval.ts'],
  agents: reference,
  sandbox: fakeSandbox(),
  judge: { model: fakeJudge({ score: 1 }) },
  ...realAgent(),
})
