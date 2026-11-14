import demo from "@/fixtures/employee-giving/demo.json";
import type { GivingRound } from "@/lib/oc-api";
import type { GivingRoundProvider } from "./provider";

const round: GivingRound = { ...demo.round, status: "upcoming", votingMethod: "quadratic", pointsPerEmployee: 100 };

export function createFixtureGivingRoundProvider(): GivingRoundProvider {
  return {
    source: "fixture",
    list(params) {
      const matches = (!params?.companyId || params.companyId === round.companyId)
        && (!params?.status || params.status === round.status);
      const start = Number.parseInt(params?.cursor ?? "0", 10) || 0;
      const items = matches ? [structuredClone(round)].slice(start, start + (params?.limit ?? 20)) : [];
      return Promise.resolve({ items, nextCursor: null });
    },
  };
}

/** Local demo preconditions; the sandbox has no proposal or voter catalogue. */
export function getGivingDemoSeed() {
  return structuredClone(demo);
}

export type GivingDemoSeed = ReturnType<typeof getGivingDemoSeed>;
