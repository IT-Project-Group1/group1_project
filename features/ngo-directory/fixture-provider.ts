import ngosJson from "@/fixtures/aid-distribution/ngos.json";
import type { Ngo } from "@/lib/oc-api";
import type { NgoProvider } from "./provider";

type FixtureNgoRow = (typeof ngosJson)[number];

/** fixtures use snake_case and `ngo_id`; the API uses camelCase and `id`. Map once, here. */
export function fromFixtureNgo(row: FixtureNgoRow): Ngo {
  return {
    id: row.ngo_id,
    name: row.name,
    country: row.country,
    kybStatus: row.kyb_status as Ngo["kybStatus"],
    contactEmail: row.contact_email,
    iban: row.iban,
  };
}

const ngos: Ngo[] = ngosJson.map(fromFixtureNgo);
const DEFAULT_LIMIT = 20;

/** Reads fixtures/aid-distribution/ngos.json. Works offline, no key needed. Paging mirrors the API (limit, cursor, nextCursor). */
export function createFixtureNgoProvider(): NgoProvider {
  return {
    source: "fixture",
    list(params) {
      const limit = params?.limit ?? DEFAULT_LIMIT;
      const start = params?.cursor ? Number.parseInt(params.cursor, 10) || 0 : 0;
      const end = start + limit;
      return Promise.resolve({ items: ngos.slice(start, end), nextCursor: end < ngos.length ? String(end) : null });
    },
    get(ngoId) {
      return Promise.resolve(ngos.find((n) => n.id === ngoId));
    },
  };
}
