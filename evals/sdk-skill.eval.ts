// #region skill-lift-eval
import { allPass, defineEval, minLift } from 'reeval'
import { hasFile, succeeded, usedSkill } from 'reeval/graders'
import { catalog, withSkill } from './sdk-skill/environments.ts'
// #docs-hide
import { canary, reference } from './sdk-skill/oracles.ts'

export default defineEval({
  compare: { baseline: catalog, variants: [withSkill] },
  trials: 4,
  gate: [allPass(), minLift(0.2)],
  pin: ['compare', 'trials'],
  // #docs-hide
  oracles: [reference, canary],
  graders: [
    succeeded('npm test'),
    hasFile('src/catalog.ts', /nextCursor/),
    // The baseline has no skill to load, so weight: 0 records the grade without scoring it.
    usedSkill('acme-sdk', { weight: 0 }),
  ],
  task: async (c) => {
    await c.send(
      'Add GET /api/catalog to the shop backend. It returns every product that is in stock, ' +
        'as { data: [...] }. Put the handler in src/catalog.ts.',
    )
    await c.exec('npm test')
  },
})
// #endregion
