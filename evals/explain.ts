// #region explain
import type { ExplainConfig } from 'reeval'
import { fakeExplain } from 'reeval/judge'

/**
 * What `reeval explain` and compare questions weigh. The fake model answers with no keys; each
 * real agent in `agents.ts` swaps in its judge's model.
 */
export const explain: ExplainConfig = {
  model: fakeExplain({}),
  instructions: 'Fewer tool calls count as a win. The SDK under test is @acme/sdk.',
}
// #endregion
