import { defineGrader } from 'reeval'
import type { CouponCase } from '../coupon-cases.eval.ts'

/** Passes when the last reply holds the case's `total` as a whole number, after `$` and `,`. */
export const exactTotal = defineGrader<CouponCase>('exact-total', {
  grade: (c) => {
    const reply = c.turns.at(-1)?.text.replaceAll(/[$,]/g, '') ?? ''
    const total = c.case.total.replaceAll('.', '\\.')
    return new RegExp(`(?<![\\d.])${total}(?!\\d)`).test(reply)
  },
})
