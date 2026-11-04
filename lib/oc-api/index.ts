import { getSandboxConfig } from "@/lib/config";
import { createOcApiClient, type ApiTrace, type OcApiClient } from "./client";

export * from "./types";
export { OcApiError } from "./errors";
export { createOcApiClient };
export type { ApiTrace, OcApiClient };

/** Server-side client built from env. Never import this from a client component. */
export function getOcApi(onTrace?: (t: ApiTrace) => void): OcApiClient {
  const { baseUrl, groupKey } = getSandboxConfig();
  return createOcApiClient({ baseUrl, groupKey, onTrace });
}
