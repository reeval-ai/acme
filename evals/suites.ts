// #region suites
import { type DefaultSuite, defineSuite } from 'reeval'

export const suites = [
  defineSuite('pr', { maxTrials: 1, budget: { trials: 40 } }),
  defineSuite('nightly', { trials: 4, record: 'always', budget: { duration: '2h' } }),
  defineSuite('track', { record: 'always' }),
]

export const defaultSuite: DefaultSuite = { ci: 'pr' }
// #endregion
