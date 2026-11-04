import { OcApiError, type OcApiClient } from "@/lib/oc-api";
import type { NgoProvider } from "./provider";

/** Reads the sandbox API through lib/oc-api. Server-side only (needs the group key). */
export function createApiNgoProvider(api: OcApiClient): NgoProvider {
  return {
    source: "api",
    async list(params) {
      const res = await api.ngos.list(params);
      return { items: res.data, nextCursor: res.meta.nextCursor };
    },
    async get(ngoId) {
      try {
        return (await api.ngos.get(ngoId)).data;
      } catch (err) {
        if (err instanceof OcApiError && err.status === 404) return undefined;
        throw err;
      }
    },
  };
}
