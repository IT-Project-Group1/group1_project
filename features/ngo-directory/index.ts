import { getDataSource } from "@/lib/config";
import { getOcApi } from "@/lib/oc-api";
import { createApiNgoProvider } from "./api-provider";
import { createFixtureNgoProvider } from "./fixture-provider";
import type { NgoProvider } from "./provider";

export type { NgoProvider } from "./provider";

/** Picks the implementation from OC_DATA_SOURCE (fixture by default). */
export function getNgoProvider(): NgoProvider {
  return getDataSource() === "api" ? createApiNgoProvider(getOcApi()) : createFixtureNgoProvider();
}
