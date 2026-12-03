// #region explain
import type { ExplainConfig } from 'reeval'

export const explain: ExplainConfig = {
  model: 'anthropic/claude-sonnet-5',
  instructions: 'Fewer tool calls count as a win. The SDK under test is @acme/sdk.',
}
// #endregion
