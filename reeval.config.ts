import { defineConfig } from 'reeval'
import { runMode } from './evals/agents.ts'
import base from './reeval.project.config.ts'

export default defineConfig((helpers) => ({ ...base(helpers), ...runMode() }))
