import { assertSafeEnvironment } from "@/lib/config";

/** Runs once when the server boots. A live Stripe key anywhere in the env stops the app. */
export function register(): void {
  assertSafeEnvironment();
}
