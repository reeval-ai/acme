import { defineConfig } from 'reeval'
import { runMode } from './evals/agents.ts'
import project from './reeval.project.config.ts'

export default defineConfig((helpers) => {
  const base = project(helpers)
  const mode = runMode()
  // A run mode swaps the explain model and keeps the project's instructions.
  return { ...base, ...mode, explain: { ...base.explain, ...mode.explain } }
})
