// #region cli-environments
import { docker } from 'reeval/sandbox'
import { cliEnv } from '../environments.ts'

const jq =
  'apt-get update && apt-get install -y --no-install-recommends jq && rm -rf /var/lib/apt/lists/*'

/**
 * `cliEnv` on an image with `jq`, and no network but the hosts a trial cannot run without. The
 * local `acme-server` needs none. The image install needs Docker, even with no keys.
 */
export const orders = cliEnv.extend('acme-cli-orders', {
  sandbox: docker({ install: [jq] }),
  egress: 'deny-all',
})
// #endregion
