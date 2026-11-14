import type { GivingRound, GivingRoundFilters } from "@/lib/oc-api";

export interface GivingRoundProvider {
  readonly source: "fixture" | "api";
  list(params?: GivingRoundFilters): Promise<{ items: GivingRound[]; nextCursor: string | null }>;
}
