/**
 * The only place environment variables are read (lint-enforced).
 * Server-only values must never be imported from client components.
 */
import { assertNoLiveKeysInEnv, assertTestKey, assertNotLiveKey } from "./stripe-guard";

export const DEFAULT_SANDBOX_API_URL = "https://sandbox-api.opencharities.com";

export type DataSource = "fixture" | "api";

export function getSandboxConfig(): { baseUrl: string; groupKey: string | undefined } {
  return {
    baseUrl: process.env.OC_SANDBOX_API_URL || DEFAULT_SANDBOX_API_URL,
    groupKey: process.env.OC_GROUP_KEY || undefined,
  };
}

export function getDataSource(): DataSource {
  return process.env.OC_DATA_SOURCE === "api" ? "api" : "fixture";
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001";
}

/** Stripe secret key, guaranteed to be a test key. Throws otherwise. */
export function getStripeSecretKey(): string {
  return assertTestKey(process.env.STRIPE_SECRET_KEY, "STRIPE_SECRET_KEY");
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

/** Publishable key if set; refused if live. */
export function getStripePublishableKey(): string | undefined {
  const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || undefined;
  assertNotLiveKey(key, "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY");
  return key;
}

/** Privy app id; the Privy example is disabled while this is empty. */
export function getPrivyAppId(): string | undefined {
  return process.env.NEXT_PUBLIC_PRIVY_APP_ID || undefined;
}

export function emulatorsEnabled(): boolean {
  return process.env.NEXT_PUBLIC_FIREBASE_EMULATORS !== "false";
}

/** Called once at server startup (instrumentation.ts). */
export function assertSafeEnvironment(): void {
  assertNoLiveKeysInEnv(process.env);
}

export const FIREBASE_DEMO_PROJECT_ID = "demo-oc-innsbruck";
export const FIREBASE_EMULATOR_HOSTS = { auth: "http://127.0.0.1:9099", firestore: { host: "127.0.0.1", port: 8080 } } as const;
