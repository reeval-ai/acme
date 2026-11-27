import { defineConfig } from 'reeval'
import { fakeJudge } from 'reeval/judge'
import { fakeSandbox } from 'reeval/sandbox'
import { oracle, profiles } from './evals/profiles.ts'

export default defineConfig({
  include: ['evals/**/*.eval.ts'],
  agents: oracle,
  sandbox: fakeSandbox(),
  judge: { model: fakeJudge({ score: 1 }) },
  profiles,
})
