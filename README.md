# OpenCharities Innsbruck starter

Starter repository for University of Innsbruck student groups building prototypes on top of OpenCharities. Generate your group repo from this template, then follow the steps below. Course runs until 14 January 2027.

Tracks: aid distribution, employee-driven giving, offchain impact proof.

## Getting started (under 10 minutes)

Requirements: Node 24 (`nvm use` reads `.nvmrc`), npm 11, Java 21+ for the Firebase emulators.

```bash
npm ci
cp .env.example .env.local     # names only; fill in what you need
npm run dev                    # http://localhost:3001
```

Open http://localhost:3001 (redirects to `/en`). The landing page shows the branded components and links to every example. With no keys set, the landing page, the NGO directory (fixture mode) and the Firebase example already work.

In a second terminal, for the Firebase example:

```bash
npm run emulators              # Auth :9099, Firestore :8080, Storage :9199, UI :4000; imports/saves local data
```

## Environment

| Variable | What for |
|---|---|
| `OC_GROUP_KEY` | Your group's key for the sandbox API (from the course team). Server-side only. |
| `OC_SANDBOX_API_URL` | Optional override of the sandbox API URL. |
| `OC_DATA_SOURCE` | `fixture` (default, offline) or `api`. |
| `STRIPE_SECRET_KEY` | Your own Stripe **test-mode** secret key (`sk_test_...`). |
| `NEXT_PUBLIC_PRIVY_APP_ID` | Optional. Turns on the Privy example. |

Never commit `.env.local`. Live Stripe keys are refused at startup.

## Examples

| Route | Shows |
|---|---|
| `/en/examples/api` | A real call to the sandbox API through a server route, with the raw request and response |
| `/en/examples/ngos` | Provider seam: same feature on fixtures or API (`OC_DATA_SOURCE`) |
| `/en/examples/stripe` | Stripe Checkout in test mode (card `4242 4242 4242 4242`) |
| `/en/examples/privy` | Embedded wallet on Ethereum Sepolia (testnet; off unless an app id is set) |
| `/en/examples/firebase` | Auth + Firestore against the local emulators |

Privy stands in for a licensed custodian wallet, which cannot be offered on a testnet. Sepolia ETH has no value.

## Commands

`npm run dev` · `npm run lint` · `npm run typecheck` · `npm test` · `npm run build` · `npm run emulators`

## Read next

- `INTEGRATION.md` — how to build so we can port your work (read this first)
- `CLAUDE.md` / `AGENTS.md` — instructions for your AI assistant
- `BRAND.md` — brand rules
- `fixtures/` — fake data with READMEs

The sandbox API contract is in `docs/sandbox-api.openapi.yaml` (OpenAPI 3.1; paste it into any viewer). `lib/oc-api` is the typed client for it.

Background on OpenCharities: clone the read-only repo `opencharities-innsbruck/oc-knowledge-students` next to this one.

## Licence

See `LICENSE-NOTICE`.

Proposal pictures use the local Storage emulator. If emulators were started before Storage was added, stop them normally with Ctrl+C, wait for export, and run `npm.cmd run emulators` again. Auth, proposals and pictures are saved in the ignored `.firebase/local-data` export; do not commit or share that private runtime folder.
