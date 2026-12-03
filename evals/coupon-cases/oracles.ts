// #region coupon-oracles
import { defineOracle } from 'reeval'

/** Replies each case's expected `total`, which every grader accepts. */
export const reference = defineOracle<{ total: string }>('reference', {
  onTurn: (c) => `Result for ${c.case.key}: ${c.case.total}`,
})

/** Replies the undiscounted total whatever the coupon, which `exact-total` must catch. */
export const canary = defineOracle<{ total: string }>('canary', {
  expect: { fail: ['exact-total'] },
  onTurn: () => 'The order total is $98.00.',
})
// #endregion
