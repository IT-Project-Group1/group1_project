# OpenCharities Innsbruck starter — instructions for your AI assistant

You are helping a University of Innsbruck student group build a **prototype on top of OpenCharities**. The team behind OpenCharities will later review it and port the good parts into their own product, so how you build matters as much as what you build. Read `INTEGRATION.md` before writing any feature.

## Stack (do not change majors, do not add heavy dependencies without asking)

Node 24 (`.nvmrc`), Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS 4, next-intl (en + nl), ESLint 9 flat config, Vitest.

**This is not the Next.js you know.** Before writing Next.js code, read the relevant guide in `node_modules/next/dist/docs/`. Notable: middleware is called `proxy.ts`, and `params`/`searchParams` are Promises you must `await`.

## Brand rules (mandatory)

- Name is always **OpenCharities**, one word.
- Use the components in `components/brand/` (Button, Card, Input, Badge, PageShell, Wordmark). Do not restyle them.
- Colours, fonts, radii and shadows come from `app/oc-tokens.css` (generated, never edit). Never write a hex colour or a font family in your own code.
- Outlined style, DM Sans, light only. No dark mode, no gradients, no waves, no other fonts.
- Full rules: `BRAND.md`. Run the `brand-check` skill before you say a UI is done.
- Copy you write is a first pass; mark it for the team to review.

## Test mode and secrets

- **Test mode only.** Stripe keys must be `sk_test_`/`pk_test_`. The app refuses `sk_live_`/`rk_live_`/`pk_live_` at startup; never try to work around that.
- Firebase runs against the local emulators only (project `demo-oc-innsbruck`).
- Privy is testnet only (Ethereum Sepolia).
- **Never commit keys or `.env*` files** (only `.env.example`, which holds names, not values). If a key appears in a diff, stop and remove it.
- Environment variables are read only in `lib/config`.

## Data

- Talk to the sandbox API through `lib/oc-api` (typed client). The group key is server-side only: never call the API from a client component, never expose `OC_GROUP_KEY`.
- The API contract is `docs/sandbox-api.openapi.yaml`; read it before guessing an endpoint or field. It is camelCase with `id` on every resource; `fixtures/` still use older snake_case names, so map them in your fixture provider (see `features/ngo-directory/fixture-provider.ts`).
- Fake data lives in `fixtures/` and has the same shapes as the API.
- Put data access behind a provider (interface + fixture implementation + API implementation); see `features/ngo-directory/`.
- The API is simulated and stateless: POSTs return plausible results but store nothing. Writes are validated: a bad body gives 400 with `error.fields`; voting in a round that is not open gives 409.

## How to work

- One feature per folder under `features/<name>/`, with tests next to the code.
- UI text goes in `messages/en.json` and `messages/nl.json`, never inline.
- Before handing work in, run `npm run lint && npm run typecheck && npm test && npm run build` (see the `ready-for-handover` skill).
- Handover is by the course process in `INTEGRATION.md`. Students never open PRs against OpenCharities' own repositories.

## Background on OpenCharities

What OpenCharities is building and why lives in a separate, read-only repository: `opencharities-innsbruck/oc-knowledge-students`. Clone it next to this repo (`../oc-knowledge-students`) and read it when you need context. Do not copy its contents into this repo.

## Skills

`.claude/skills/`: `brand-check`, `add-api-feature`, `ready-for-handover`.
