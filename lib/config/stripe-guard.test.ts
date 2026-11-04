import { describe, expect, it } from "vitest";
import { assertNoLiveKeysInEnv, assertNotLiveKey, assertTestKey, LiveKeyRefusedError } from "./stripe-guard";

describe("stripe test-mode guard", () => {
  it.each(["sk_live_abc123", "rk_live_abc123", "pk_live_abc123"])("refuses %s", (key) => {
    expect(() => assertNotLiveKey(key, "X")).toThrow(LiveKeyRefusedError);
    expect(() => assertTestKey(key, "X")).toThrow(/LIVE Stripe key/);
  });

  it("accepts test keys and empty values", () => {
    expect(assertTestKey("sk_test_abc", "X")).toBe("sk_test_abc");
    expect(() => assertNotLiveKey(undefined, "X")).not.toThrow();
  });

  it("rejects missing or unknown keys", () => {
    expect(() => assertTestKey(undefined, "X")).toThrow(/not set/);
    expect(() => assertTestKey("whsec_abc", "X")).toThrow(/not a Stripe test key/);
  });

  it("finds a live key hidden in any env var", () => {
    expect(() => assertNoLiveKeysInEnv({ A: "fine", B: "prefix sk_live_zzz9" })).toThrow(/B/);
    expect(() => assertNoLiveKeysInEnv({ A: "sk_test_ok" })).not.toThrow();
  });
});
