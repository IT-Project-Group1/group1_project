import type { AccountProvider } from "./provider";

/** The sandbox OpenAPI contract contains no account endpoints. */
export function createApiAccountProvider(): AccountProvider {
  const unsupported = () => Promise.reject(new Error("account_api_unavailable"));
  return { current: unsupported, signIn: unsupported, signUp: unsupported, updateName: unsupported, signOut: unsupported, subscribe(_next, error) { error(); return () => {}; } };
}
