import { getDataSource } from "@/lib/config";
import { getOcApi } from "@/lib/oc-api";
import { createApiGivingRoundProvider } from "./api-provider";
import { createFixtureGivingRoundProvider } from "./fixture-provider";

export { GivingOverview } from "./GivingOverview";
export type { GivingRoundProvider } from "./provider";

export function getGivingRoundProvider() {
  return getDataSource() === "api"
    ? createApiGivingRoundProvider(getOcApi())
    : createFixtureGivingRoundProvider();
}

export { getGivingDemoSeed } from "./fixture-provider";
