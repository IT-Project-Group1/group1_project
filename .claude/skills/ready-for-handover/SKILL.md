---
name: ready-for-handover
description: Check that the prototype is ready to hand in to the OpenCharities team. Use before a deadline, demo or handover.
---

# ready-for-handover

Run these in order and fix failures before continuing:

1. `npm run lint && npm run typecheck && npm test && npm run build` must all pass.
2. **Secrets**: `git status` shows no `.env*` file other than `.env.example`; search the repo for `sk_`, `pk_`, `rk_`, `whsec_`, private keys and group keys. Nothing real may be committed (also check git history of your branch).
3. **Test mode**: no live Stripe key anywhere; no real Firebase project id; wallets on Sepolia only.
4. **Seam**: every feature reads data through a provider (interface + fixture + API implementation) and has tests. No `process.env` outside `lib/config`.
5. **i18n**: no user-visible string outside `messages/`; `en.json` and `nl.json` have the same keys.
6. **Brand**: run the `brand-check` skill.
7. **Dependencies**: list any dependency added since the template (`git diff <template-commit> -- package.json`) and justify each in `HANDOVER.md`.
8. **Write `HANDOVER.md`**: what it does, feature folders added, new env vars, API endpoints used and wished for, known gaps, and which copy is a first pass for the team to review.
9. Hand in as the course instructs. Do not open pull requests into any OpenCharities repository.
