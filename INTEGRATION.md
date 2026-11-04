# INTEGRATION.md — building so we can port it

Your prototype is judged on the idea and on how easily we could move it into the real OpenCharities product. Follow these rules and porting becomes copy, adapt, review.

## 1. Folder conventions

```
app/            routes only: thin pages that compose features
components/     shared UI (components/brand/ is the OpenCharities kit)
features/<name>/  ONE feature per folder: UI, logic, provider, tests
lib/            shared plumbing: config, oc-api, firebase, small helpers
messages/       en.json and nl.json
fixtures/       fake data (read-only)
```

A feature folder is self-contained: another feature must never reach into its internals. Share through `index.ts` only. If two features need the same thing, move it to `lib/` and say so in your handover notes.

## 2. Data access only through a provider seam

For every piece of data your feature reads or writes, define:

1. an **interface** (`provider.ts`) describing what the feature needs, in your domain's words;
2. a **fixture implementation** (reads `fixtures/`, works offline) that maps the snake_case fixture rows to the same camelCase types the API returns, so both implementations give identical shapes;
3. an **API implementation** (calls `lib/oc-api`, server-side).

UI and logic only ever see the interface. See `features/ngo-directory/` for a complete example including tests. When we port, we write a third implementation against our real data and nothing else changes. If you skip the seam, we have to rewrite your feature.

## 3. Configuration

No `process.env` outside `lib/config` (lint enforces it). Add new variables to `lib/config`, to `.env.example` (name only), and mention them in your handover notes. Secrets are server-side; only names starting `NEXT_PUBLIC_` reach the browser, and nothing secret may use that prefix.

## 4. i18n

Every user-visible string lives in `messages/en.json` and `messages/nl.json` (next-intl). No inline strings in components. Keep keys grouped per feature.

## 5. Dependencies

The stack matches ours on purpose. Do not add heavy dependencies (UI kits, state libraries, ORMs, CSS-in-JS, charting suites) without asking first; small, well-known utilities are fine if you justify them in your notes. Never change major versions of Next, React, TypeScript, Tailwind or ESLint.

## 6. Tests

Tests sit next to the code (`thing.ts` and `thing.test.ts`). Test your logic and your providers; you do not need to test the brand components. Tests must not call the network.

## 7. Brand, test mode, secrets

See `CLAUDE.md` and `BRAND.md`. Use `components/brand`, no hard-coded colours or fonts. Test mode only. No secrets in git.

## 8. Handover

1. Make sure `npm run lint && npm run typecheck && npm test && npm run build` pass (the `ready-for-handover` skill checks this).
2. Add a `HANDOVER.md` at the repo root: what the prototype does, which feature folders it adds, new env vars, which API endpoints it relies on (and any you wished existed), known gaps.
3. Hand in as the course instructs. We review the repository and port what is useful through **our own** pull requests, with our own review. **Students never open pull requests into any OpenCharities repository.**
4. Expect questions. Anything we port is rewritten against our standards; a clean seam and tests are what make that fast.

## 9. What not to build

No real payments, no real money movement, no biometric data, no real personal data. Everything is fake and in test mode.
