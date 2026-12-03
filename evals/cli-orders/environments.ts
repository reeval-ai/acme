// #region cli-environments
import { docker } from 'reeval/sandbox'
import { ACME_BASE_URL } from '../acme-api.ts'
import { cliEnv } from '../environments.ts'

const jq =
  'apt-get update && apt-get install -y --no-install-recommends jq && rm -rf /var/lib/apt/lists/*'

/** `cliEnv` on an image with `jq`, and no network but the Acme API. */
export const orders = cliEnv.extend('acme-cli-orders', {
  sandbox: docker({ install: [jq] }),
  egress: { allow: [new URL(ACME_BASE_URL).hostname] },
})
// #endregion
