// #region cli-environments
import { docker } from 'reeval/sandbox'
import { acmeCli } from '../environments.ts'

const jq =
  'apt-get update && apt-get install -y --no-install-recommends jq && rm -rf /var/lib/apt/lists/*'

/** `acmeCli` on an image with `jq`, and no network but the Acme API. */
export const orders = acmeCli.extend('acme-cli-orders', {
  sandbox: docker({ install: [jq] }),
  egress: { allow: ['acme-api.invertase.workers.dev'] },
})
// #endregion
