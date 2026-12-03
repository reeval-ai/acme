// #region suites
import { type DefaultSuite, defineSuite } from 'reeval'

/** `pr` keeps a pull request's run small, `nightly` runs every eval in depth, `track` records. */
export const suites = [
  defineSuite('pr', { maxTrials: 1, budget: { trials: 40 } }),
  defineSuite('nightly', { trials: 4, record: 'always', budget: { duration: '2h' } }),
  defineSuite('track', { record: 'always' }),
]

/** In CI, a run that names no suite is a `pr` run. */
export const defaultSuite: DefaultSuite = { ci: 'pr' }
// #endregion
