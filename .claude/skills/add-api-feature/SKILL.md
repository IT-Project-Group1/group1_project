---
name: add-api-feature
description: Add a new feature that reads or writes sandbox API data the way INTEGRATION.md requires (provider seam, fixtures, tests, i18n). Use when starting a feature or screen that needs data.
---

# add-api-feature

Read `INTEGRATION.md` and `features/ngo-directory/` (the reference example) first.

1. **Name the feature** and create `features/<name>/`.
2. **Define the types**. Reuse types from `lib/oc-api/types.ts`. If the endpoint you need is missing from `docs/sandbox-api.openapi.yaml`, say so in `HANDOVER.md`; do not invent fields silently.
3. **Write `provider.ts`**: an interface in the feature's own words (what it needs, not how it is fetched).
4. **Fixture implementation** (`fixture-provider.ts`) reading `fixtures/`. It must work offline.
5. **API implementation** (`api-provider.ts`) using `getOcApi()` from `lib/oc-api`. Server-side only; the group key must never reach a client component.
6. **`index.ts`** exports a `get<Name>Provider()` that chooses by `getDataSource()` from `lib/config`. Never read `process.env` yourself.
7. **Tests** next to the code (`provider.test.ts`): both implementations, including a not-found case. Use a fake `fetch`; tests must not hit the network.
8. **UI**: a thin page in `app/[locale]/...` that composes the feature; components from `components/brand`; strings in both `messages/en.json` and `messages/nl.json`.
9. Writes (POST) are simulated by the sandbox: show that honestly in the UI ("simulated"), using `meta.simulated`.
10. Run `npm run lint && npm run typecheck && npm test`.
