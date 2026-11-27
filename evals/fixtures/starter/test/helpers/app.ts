import { Acme } from '@acme/sdk'
import { type Emulator, startEmulator } from './emulator.ts'

/** The API key the app and the tests share. Each emulator keeps its own state per key. */
export const API_KEY = 'acme_test_starter'

/** The app under test, wired to a running emulator. */
export interface TestApp {
  /** `handle` from `src/app.ts`. */
  handle: (request: Request) => Promise<Response>
  /** A client of the same emulator and key, to set up carts and inspect orders. */
  acme: Acme
  /** The emulator. */
  emulator: Emulator
}

/**
 * Starts an emulator, points the SDK's environment variables at it, then imports `src/app.ts`.
 *
 * The import comes after the variables are set, so a client that the app creates when its module
 * loads reads them too.
 *
 * @returns The app and a client of the same tenant. Call `emulator.stop()` when done.
 */
export async function startApp(): Promise<TestApp> {
  const emulator = await startEmulator()
  process.env.ACME_BASE_URL = emulator.url
  process.env.ACME_API_KEY = API_KEY
  try {
    const { handle } = await import('../../src/app.ts')
    return { handle, acme: new Acme({ apiKey: API_KEY, baseUrl: emulator.url }), emulator }
  } catch (error) {
    await emulator.stop()
    throw error
  }
}
