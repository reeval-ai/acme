// #region tdd-shared
import { shared } from '../shared.ts'

/** The SDK eval options plus the `tdd` tag. */
export const tdd = { ...shared, tags: [...shared.tags, 'tdd'] }
// #endregion
