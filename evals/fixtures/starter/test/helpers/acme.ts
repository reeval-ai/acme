const HOSTED_API = 'https://acme-api.invertase.workers.dev'

/** An Acme API origin and a test key on it. */
export interface TestKey {
  /** `ACME_BASE_URL`, or the hosted Acme API when it is unset. */
  baseUrl: string
  /** A new `acme_test_` key. */
  apiKey: string
}

/**
 * Makes a new `acme_test_` key and sets `ACME_BASE_URL` and `ACME_API_KEY` for the SDK. A new key
 * starts from the seed data, so tests on their own keys share no state.
 *
 * @returns The origin and the key the variables now hold.
 */
export function useNewTestKey(): TestKey {
  const baseUrl = process.env.ACME_BASE_URL || HOSTED_API
  const apiKey = `acme_test_${crypto.randomUUID()}`
  process.env.ACME_BASE_URL = baseUrl
  process.env.ACME_API_KEY = apiKey
  return { baseUrl, apiKey }
}
