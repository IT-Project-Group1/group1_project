# Website verification

Test period: 14–15 December 2026. Final follow-up completed on 15 December 2026. No blocking failures remain in the tested flows.

The checks use an isolated Firebase Emulator Suite and a local production preview. Existing application accounts, proposals and voting data are not reset. No code or conversations are published as part of testing.

## Coverage

| Area | Verification |
| --- | --- |
| Automated checks | ESLint, TypeScript, 206 tests across 25 files, and production build using Node 24 |
| Routes and translations | 78 page/query combinations in English, Dutch and Austrian German; missing and removed pages return 404 |
| Mobile screens | 33 main screens and 15 developer-example screens across all three languages |
| Accounts | Required registration fields, domain roles, wrong passwords, duplicate emails, three organiser accounts with a fourth rejected, and more than 20 student registrations |
| Profile and navigation | Profile editing and persistence, named profile menu, named sign-out confirmation with cancel/confirm, page links and language switching |
| Proposals | Open/closed submissions, organiser-only proposals, validation, public project pictures, optional links and private supporting files |
| Review | Reversible review decisions before publication, publication locks and voter visibility |
| Voting | Single-choice, multiple-selection and ranked scoring; concurrent duplicate-vote attempts; one final ballot per student per round |
| Results | Separate close/count/review/publish steps; private counts; public published results; exact funding caps and remaining budget |
| Round management | Empty-round deletion, completed-round cleanup, shared-data preservation, and idempotent demo proposals |
| Developer examples | Separate anonymous Firebase diagnostics, private diagnostic notes, API/checkout failure handling and public sandbox health |
| Assets and source audit | All 14 public assets served successfully; no credential-pattern findings in the checked source and main history; no tracked private environment files |

## Issues corrected

- German checkout return paths were missing from locale validation.
- API and checkout example forms did not handle rejected network requests. They now show translated errors and allow retrying; requests have time limits.
- The Firebase note example used a collection blocked by the application's rules and could replace the main account session. Diagnostics now use a separate Firebase app with an in-memory anonymous session and private per-session notes. They do not create application profiles or consume organiser slots.
- The API example's endpoint selector caused horizontal scrolling on mobile.
- The private vote-count view used a published-results label for screen readers.
- Organiser evidence review used an upload instruction as a file heading.
- Funding summary amounts could split across lines or overflow narrow columns.
- Long German voting headings could widen very narrow screens.

## Final follow-up

Passed on 15 December:

- Final Node 24 production build, ESLint, TypeScript and all 206 automated tests.
- Live provider checks for registration, permissions, all three voting methods, duplicate-vote protection, funding caps and round cleanup.
- The student/organiser browser journey, including picture/PDF uploads, review, ranked voting, private counting, publication, profile editing and sign-out confirmation.
- Twelve results-layout checks: 320, 375, 768 and 1280 pixels in each of EN, NL and de-AT. Budget amounts stay on one line and no horizontal overflow was found.
- Completed-round deletion with cancel/confirm, and empty-round deletion using the actual organiser controls.
- Single-choice and multiple-selection browser ballots, including changing selections, confirmation and persisted one-vote state.
- A successful sandbox health request through the browser's API playground.

Permission-denied responses deliberately triggered by negative tests were expected. Main application data was preserved; temporary credentials and test services were cleaned up. Committing and publishing are handled separately from this verification.

## Limits

- Browser automation uses Chrome, with desktop and mobile viewport emulation. This is not a certification of every browser, device or accessibility tool.
- Stripe and Privy remain optional test-mode integrations. No real payment, wallet funding or email delivery is performed. Checkout network failures and test/live-key guards are checked; a complete external checkout/wallet journey is not verified.
- Supporting files are checked for allowed types, size and basic signatures. This does not verify a project's authenticity or provide malware scanning.
- The installed default Node version is 26; project validation uses a temporary Node 24 runtime to match `.nvmrc`. Project dependencies and version requirements are unchanged.

Detailed local verification artifacts are kept under the ignored `.firebase/verification/` directory. Temporary account credentials and browser sessions are removed after the final checks. New translated copy remains a first pass for team review.
