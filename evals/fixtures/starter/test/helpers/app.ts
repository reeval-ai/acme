import { Acme } from '@acme/sdk'
import { type TestKey, useNewTestKey } from './acme.ts'

/** The app under test, wired to the Acme API with a new test key. */
export interface TestApp extends TestKey {
  /** `handle` from `src/app.ts`. */
  handle: (request: Request) => Promise<Response>
  /** A client of the same API and key, to set up carts and inspect orders. */
  acme: Acme
}

/**
 * Sets the SDK's environment variables to a new test key, then imports `src/app.ts`.
 *
 * The import comes after the variables are set, so a client that the app creates when its module
 * loads reads them too.
 *
 * @returns The app and a client of the same key.
 */
export async function startApp(): Promise<TestApp> {
  const key = useNewTestKey()
  const { handle } = await import('../../src/app.ts')
  return { ...key, handle, acme: new Acme(key) }
}
