---
name: brand-check
description: Check the UI you built against the OpenCharities brand rules. Use before saying any screen is done, or when asked to review styling.
---

# brand-check

Read `BRAND.md` first, then check every file you added or changed under `app/`, `components/` and `features/`:

1. **Name**: "OpenCharities" is one word everywhere (copy, comments, metadata). Search for "Open Charities" and "Opencharities".
2. **Tokens only**: no hex or rgb colours, no `font-family` other than `var(--oc-font-sans)` / `var(--oc-font-accent)`, no ad-hoc shadows. Search the diff for `#[0-9a-fA-F]{3,8}` and `rgb(`.
3. **Components**: buttons, cards, inputs and badges come from `components/brand`. Nothing re-implements them.
4. **Outlined style**: boxes have the 2px outline; one offset shadow per cluster (nested cards use `flat`); no gradients except an approved hero wash; no waves.
5. **Light only**: no dark mode, no `prefers-color-scheme` styles.
6. **Type**: DM Sans; the accent face only for the wordmark "Open" and at most one short phrase (5 words or fewer) per page; headings are text colour, not purple.
7. **States and a11y**: every input has a visible label; tap targets at least 44px; focus ring visible; status badges carry text, not colour alone; Dutch strings (about 20% longer) do not break layouts.
8. **Copy**: all strings in `messages/en.json` and `messages/nl.json`. Mark new copy as a first pass for the team to review.

Report each finding as file, line, rule. Fix what is clearly wrong; ask when a rule and the design disagree.
