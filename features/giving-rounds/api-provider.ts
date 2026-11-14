import type { OcApiClient } from "@/lib/oc-api";
import type { GivingRoundProvider } from "./provider";

/** Server-side catalogue only; sandbox writes do not persist. */
export function createApiGivingRoundProvider(api: OcApiClient): GivingRoundProvider {
  return {
    source: "api",
    async list(params) {
      const response = await api.givingRounds.list(params);
      return { items: response.data, nextCursor: response.meta.nextCursor };
    },
  };
}
