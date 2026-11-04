/**
 * Test-mode guard. This course is test mode only: any live Stripe key (secret,
 * restricted or publishable) is refused with a clear error, never used.
 */
const LIVE_KEY = /\b(sk|rk|pk)_live_[A-Za-z0-9]+/;
const TEST_KEY = /^(sk|rk|pk)_test_/;

export class LiveKeyRefusedError extends Error {
  constructor(where: string) {
    super(
      `Refusing to start: ${where} contains a LIVE Stripe key (sk_live_/rk_live_/pk_live_). ` +
        "This project is test mode only. Remove the key and use a sk_test_/pk_test_ key from your own Stripe test-mode account.",
    );
    this.name = "LiveKeyRefusedError";
  }
}

/** Throws if the value looks like a live key. Empty/undefined is fine. */
export function assertNotLiveKey(value: string | undefined, where: string): void {
  if (value && LIVE_KEY.test(value)) throw new LiveKeyRefusedError(where);
}

/** For keys that must be present: must be a test key, nothing else is accepted. */
export function assertTestKey(value: string | undefined, where: string): string {
  if (!value) throw new Error(`${where} is not set. Add your Stripe TEST key to .env.local.`);
  assertNotLiveKey(value, where);
  if (!TEST_KEY.test(value)) {
    throw new Error(`${where} is not a Stripe test key (expected it to start with sk_test_, rk_test_ or pk_test_).`);
  }
  return value;
}

/** Scans a whole environment object; used at startup so a live key anywhere stops the app. */
export function assertNoLiveKeysInEnv(env: Record<string, string | undefined>): void {
  for (const [name, value] of Object.entries(env)) assertNotLiveKey(value, name);
}
