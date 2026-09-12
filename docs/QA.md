# Verification history

## v0.4.1 · readable tables · 2026-09-11

Implemented the table brief in the existing repository root. Web holdings and breach history now use semantic tables with a visible caption, column headers, and first-cell row headers. Each inferred holding retains qualified wording, a confidence word, and its mail basis. Overview counts combine Likely and Possible companies in one row per holding. Company tables retain the full basis and observation provenance. Each breach report still carries its own personal-inclusion disclaimer; attribution and retrieval date appear once per company table. The caption is above the rows, following the brief's governing visibility rule rather than its conflicting below-table company example.

This is a presentation change: a before/after SHA-256 comparison confirms no changes to domain logic, inference rules, breach matching or the bundled snapshot, import/Gmail pipelines, storage code, or the workspace provider. Short overview bases live separately in `lib/presentation/holdings.ts`. No new direct runtime dependency, network behavior, schema, identity input, or personal score was added. The existing SDK's four recommended compatible patches were applied using `expo install` to satisfy the required compatibility checks: Expo 57.0.22, Constants 57.0.18, Linking 57.0.10, and Router 57.0.21. The lockfile was preserved. No commit, push, or deployment was performed.

### Readability measurements

Counts use all rendered body text, including navigation and source controls, with the same four-company synthetic MBOX workspace before and after. The fixture contains shipping/transaction, recovery, policy-notice, and bulk mail; it supplies both account confidence levels without accessing personal results. The brief's reference counts were 436/563; this reproducible local baseline was 435/561.

| Screen / width               | Before | After |
| ---------------------------- | -----: | ----: |
| Overview · 1440px            |    435 |   173 |
| Overview · 390px / 320px     |    435 |   174 |
| Company page · 1440px        |    561 |   512 |
| Company page · 390px / 320px |    561 |   514 |

The overview summary itself is 136 words at desktop width and 137 at mobile widths. Its five repeated inference disclaimers become one table caption; the measured company card's three become one. Broader company details and breach limitations remain present, so its whole-page reduction is smaller. The two-report LinkedIn fixture still has two personal-inclusion disclaimers and one source/retrieval caption.

### Accessibility and visual checks

Screenshots of the overview, company holdings, and multiple breach reports were inspected at 1440×1000, 390×844, and 320×780. Three columns become two below 720px; confidence joins the first cell. Long domains wrap and document width stays within the viewport, using the original shared `noOverflow` assertion. Tests check one main heading, controls at least 44×44, visible captions used as table names, row/column scope, explicit confidence words, qualified verbs, and separation from policy content. Component tests also cover the exact 719/720px boundary.

WCAG contrast ratios calculated from the existing sRGB tokens, using `(lighter luminance + 0.05) / (darker luminance + 0.05)`:

| Foreground / background                |   Ratio |
| -------------------------------------- | ------: |
| Ink `#233C36` / white card             | 11.86:1 |
| Ink / pale header `#E8F0E8`            | 10.20:1 |
| Muted `#60716A` / white card           |  5.16:1 |
| Muted / page `#F7F8F3`                 |  4.84:1 |
| Amber text `#765615` / badge `#F8F0DA` |  5.93:1 |
| Control border `#7A8A80` / white       |  3.64:1 |
| Control border / pale header           |  3.13:1 |
| Control border / amber badge           |  3.20:1 |

No new colors were introduced. Table and card boundaries use `controlBorder`, not the low-contrast decorative border token. Confidence is expressed in words as well as badge styling.

### Executed checks

| Check                                 | Result                                                                     |
| ------------------------------------- | -------------------------------------------------------------------------- |
| `npm run typecheck` / `npm run lint`  | Passed                                                                     |
| `npm test`                            | 146 tests across 13 files; all 140 baseline cases retained                 |
| `npm run test:e2e`                    | 66 passed in 53.3 seconds; all 60 prior journeys plus six new table cases  |
| `npm run build:web`                   | Fresh local export passed as part of the browser run                       |
| `npx expo install --check`            | Dependencies up to date                                                    |
| `npx expo-doctor`                     | 21/21 passed                                                               |
| `npm audit --omit=dev`                | 13 moderate entries, zero high/critical; unresolved, expected nonzero exit |
| `npm run format` / `git diff --check` | Completed / clean                                                          |

Two earlier complete browser runs each passed 65/66. One timed out during a new desktop screenshot and the other during the existing narrow graph screenshot; the latter exhausted the test budget before the next click, despite that button being present in the snapshot. No assertion, timeout, or retry setting was relaxed. The final complete run passed all 66 cases in 53.3 seconds, including both previously timed-out cases.

Limits: Gmail tests use mocked Google responses and synthetic mail. The user's existing local Gmail page and results were not read or reloaded. Native fallback, real-device touch, VoiceOver/TalkBack, Safari, Firefox, and live Google OAuth remain unverified; semantic HTML checks are not a screen-reader certification. Existing privacy/storage and dependency limitations remain in [SECURITY.md](../SECURITY.md).

## v0.4 · mail clues and next steps · 2026-09-09

Implemented the user-authorized v0.4 brief directly in the existing repository root, preserving pre-existing uncommitted v0.2/v0.3 work. No new runtime dependencies, account/identity inputs, backend, automated sending, commit, push, merge, or deployment. The user's existing Gmail page and personal browser results were not used for these tests or reloaded during this work.

Baseline TypeScript, lint, and 101 unit tests passed. The baseline browser run passed 50 of 51: the narrow long-domain map control could briefly use the desktop fallback width before measurement. The graph now waits for a measured width. F1–F8 were addressed before adding v0.4 features, with focused parser, cross-tab, and Gmail pagination regressions.

| Check                                 | Result                                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run typecheck` / `npm run lint`  | Passed                                                                                           |
| `npm test`                            | 140 tests across 12 files, including the 101 original cases                                      |
| `npm run test:e2e`                    | 60 passed, including all 51 previous journeys and 9 new cases at 1440×1000, 390×844, and 320×780 |
| `npm run build:web`                   | Fresh local web export passed as part of the browser suite                                       |
| `npx expo install --check`            | Dependencies are up to date                                                                      |
| `npx expo-doctor`                     | 21/21 passed                                                                                     |
| `npm audit --omit=dev`                | 13 moderate entries, zero high/critical; expected nonzero exit, unresolved                       |
| `npm run format` / `git diff --check` | Completed / clean                                                                                |

New domain/component coverage includes every signal and pair, SHIPPING patterns, sorted signal union and legacy normalization, no postal inference from generic receipts, separate basis/confidence/disclaimer blocks, snapshot filtering and validation, exact-domain near misses, dated negative checks, identityMatched remaining false, unchanged bundled catalog restrictions and personal scores, request placeholders/URI safety/ownership, separate-consent task persistence/removal, and all-or-none stale/duplicate/over-cap bulk validation. Gmail deduplication now asserts the retained union.

The public developer refresh actually fetched the unauthenticated HIBP list and retained 966 validated records dated 2026-09-09. This was a public metadata request with no personal parameters. The app, build, and tests do not run that refresh. The data is attributed; unverified reports stay unverified. Malware/stealer-log entries are additionally excluded, and incident dates are not mislabeled publication dates. These source-driven refinements to the brief are documented in [BREACHES](BREACHES.md). No catalog policy review dates were advanced.

New browser journeys use synthetic MBOX fixtures and a bundled public Adobe report to exercise per-candidate estimates, exact bulk previews/filtering, company inference/policy separation, dated matched/unmatched breach history, request copy and mailto attributes, absent identity inputs, no automatic completion/sending, the overview request shortcut, holding groups and geometry, and consent-gated request-status restoration/removal. Network assertions reject third-party and body-bearing requests during the file-to-company/request flow. Existing edge-gap tests, unsupported relationship-kind rejections, demo scores 48/78 with 6/8 and 4/5 coverage, and personal null scores still pass.

Browser verification found and fixed overlapping overview cards at mobile widths: desktop flex sizing is now applied only in the horizontal layout. The earlier reviewed-control test was updated to expect the original task plus two new untouched templates after undo, while still verifying the reviewed destination and unverified opening status. One mobile Gmail cancellation attempt timed out after Chrome's scroll step; it was not reproduced in the complete final run, and that test was not weakened or given extra retries. The complete final run passed in 50.1 seconds. Desktop/narrow screenshots of company history, request templates, the overview shortcut, and holding-group maps were inspected; layouts are legible without horizontal control overflow.

Limits: automated Gmail tests still mock Google. The user reported a live read before this release, but agent-observed live OAuth/read/revocation and Google public verification remain unverified. Native devices, real touch, VoiceOver/TalkBack, Safari/Firefox, multi-GB import profiling, bundle-evaluation failure handling, blocked sessionStorage breadcrumbs, and truly simultaneous localStorage writes remain unresolved/unverified as documented. Old signal unions and incorrectly merged domains cannot be reconstructed from discarded headers; no silent re-import or remapping is claimed. No filled identity data or personal mailbox results were written to the repository.

## Local Google client configuration · 2026-09-09

The user supplied a public OAuth web client ID and confirmed their Google-side setup. It is configured in the Git-ignored `.env.local`; no account email, client secret, password, or token was added to project configuration. Expo was started on `http://localhost:8081`, and the rendered Gmail setup screen showed the configured ID and enabled Connect Gmail button. No Google permission was granted and no real mail was read during this check. The user's live sign-in remains the next step.

The missing-client browser test now explicitly empties the field so that developer-local configuration does not invalidate the test. The complete 51-test browser suite passed with the environment file present. Development-screen inspection then found empty-string conditionals triggering React Native Web's text-node warning; boolean guards fixed the import/Gmail status displays. After that fix, TypeScript, lint, 101 unit tests, a fresh web build, and the 30 affected Gmail/file-import browser journeys passed. The development page was reloaded and verified without the warning. Formatting and `git diff --check` passed. Dependencies were unchanged; compatibility and advisory results below were not rerun for this configuration change. Nothing was committed or pushed.

## v0.3 · optional Gmail headers · 2026-09-08

The user authorized direct Gmail access after Part A. This version adds an interactive browser connection with only `gmail.metadata`, followed by a separately requested, bounded header read and the existing confirmation queue. Google Cloud client setup is not configured; all authorization and Gmail integration tests use intercepted responses and synthetic data. No real account was connected.

| Check                                 | Result                                                                                         |
| ------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `npm run typecheck`                   | Passed                                                                                         |
| `npm run lint`                        | Passed                                                                                         |
| `npm test`                            | 101 passed across 7 files: 83 Part A tests plus 18 Gmail cases                                 |
| `npm run test:e2e`                    | 51 passed: 36 Part A journeys plus 15 Gmail journeys across desktop, mobile, and narrow widths |
| `npm run build:web`                   | Passed as part of the fresh browser test build; local export only                              |
| `npx expo install --check`            | Dependencies up to date (online check)                                                         |
| `npx expo-doctor`                     | 21/21 passed                                                                                   |
| `npm audit --omit=dev`                | Unchanged 13 moderate entries; zero high/critical; unresolved                                  |
| `npm run format` / `git diff --check` | Completed / clean                                                                              |

Gmail API tests verify minimal fields/scope, fixed endpoints and Authorization headers, message/domain deduplication, pagination and limits, malformed/excluded headers, bounded response sizes, ID mismatches, cancellation, controlled API errors, explicit confirmation, file/Gmail provenance, and separate saved-state projection. Authorization tests check narrow permissions, no implicit authorization, denial, broader-scope rejection, stale callbacks after cancellation/disposal, setup correction, popup failures, expiry, and confirmed versus unconfirmed revocation. Tokens do not enter UI/workspace state or storage.

Browser journeys exercise opt-in SDK loading, no mail requests merely from granting permission, explicit reads, confirm/reject, Gmail evidence labels, null excerpts, separate persistence consent, no restored token after reload, denial, cancellation, expired access, revocation uncertainty, and demo guards. Request and storage assertions reject synthetic token, subject, address, and message-ID leakage. The original local-file journey still rejects external and upload requests. Google setup controls pass viewport-bound checks; setup and evidence screenshots were inspected at desktop/mobile/narrow sizes.

No direct runtime dependency was added for Gmail; Google's authorization library is loaded only after the connection click. The browser flow uses an optional public client ID, no server secret or refresh token, and no backend. [GMAIL_SETUP.md](GMAIL_SETUP.md) provides private-test setup and explains the token lifecycle, inherited import-saving choice, bounded coverage, and shared workspace across Google accounts. The historical Part A review handoff is marked as preceding this new authorization.

Remaining verification: real OAuth popup/consent behavior, API enablement and origin configuration, live Gmail responses/CORS, and revocation of an actual Google grant. Google policy eligibility and verification, deployment headers, and local storage protection need review before public distribution. Native Gmail access is not implemented. Native devices, real touch, VoiceOver/TalkBack, Safari, and Firefox remain unverified. Mocked success is not a live-integration or Google-verification claim. No commit, push, merge, or deployment was performed.

## v0.2 Part A · 2026-09-08

Environment: macOS, Node 22.14.0, npm 10.9.2, Expo 57.0.21, Expo Router 57.0.20, Chrome. Baseline before implementation: 47 unit/provider tests and 21 browser journeys passed. Part B is deferred pending Part A review and merge; personal scores remain null.

| Check                                 | Result                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------- |
| `npm run typecheck`                   | Passed                                                                  |
| `npm run lint`                        | Passed                                                                  |
| `npm test`                            | 83 passed across 5 files: original 47 plus 36 new cases                 |
| `npm run test:e2e`                    | 36 passed: original 21 plus 15 new cases at 1440×1000, 390×844, 320×780 |
| `npx expo install --check`            | Dependencies up to date (online metadata check)                         |
| `npx expo-doctor`                     | 21/21 passed                                                            |
| `npm run build:web`                   | Passed as part of the fresh browser test build; local export only       |
| `npm audit --omit=dev`                | 13 moderate, zero high/critical; expected nonzero exit, unresolved      |
| `npm run format` / `git diff --check` | Completed / clean                                                       |

Doctor initially reported newly available Expo/Router SDK patches. These were applied with `expo install`, preserving the lockfile and supported React/React Native versions. No direct runtime dependencies were added. The brief mentioned 14 moderate advisories; the actual before/after patch audits on this date returned 13. Documentation records the observed result; no forced dependency fixes were applied.

New coverage verifies chunk/fold boundaries, all 16 subject phrases/classes, encoded subjects, multi-part suffixes, exclusion domains, dedupe/strongest evidence, malformed headers, a 2 MB body line, cancellation, explicit confirmation, persistent rejection decisions, exact service-domain matching, discovered-company ownership, and observation scope. Storage/provider tests check legacy rejection, private import projection even with Remember on, separate opt-in, consent revocation including failed rewrites, strict records, no persisted queue/summary, preserved session imports across tabs, same-batch pending edit conflicts, and explicit reload recovery.

Browser tests use synthetic MBOX messages only. They exercise review, weak-match expansion, confirmation/rejection/re-import/Forget, distinct blue dotted edges and null excerpts, discovered company category editing and unknown policies, saved import reload on a domain-derived route, separate consent/revocation, cancellation on Cancel/Forget/unmount, demo-mode guards, v1 rejection, and storage alerts inside dialogs. The complete import journey rejects all requests outside the local origin and all non-GET/HEAD or body-bearing requests, covering uploads to the same origin as well as third parties. Storage and evidence assertions reject synthetic raw-address, subject, body, and filename sentinels.

Verification found and fixed a clipped Import button in narrow map controls. Import instructions, review controls, discovered-company evidence and categories, and wrapped long-domain graph layouts were checked with automated bounds assertions and screenshots. Empty setup/demo and missing-company routes now have one main heading. Original source-link protections, demo labels/scores, task semantics, and two-tab deletion tests continue to pass.

Limits: no real mailbox was accessed. Multi-GB import throughput/heap profiling and all MBOX dialects are unverified; the parser's bounded buffers are covered by code inspection and synthetic tests, not a multi-GB benchmark. Native iOS/Android, real-device touch, VoiceOver/TalkBack, Safari, Firefox, signed-in provider controls, initial bundle-evaluation errors, and the sessionStorage-blocked failure breadcrumb remain unverified or unsupported. Cross-tab conflict detection is not atomic locking. See [IMPORT.md](IMPORT.md) and [SECURITY.md](../SECURITY.md). Nothing was committed, pushed, merged, or deployed.

## v0.1 baseline · 2026-09-07

Environment: macOS, Node 22.14.0, npm 10.9.2, Expo 57.0.20, Chrome.

## Completed checks

- Strict TypeScript: passed.
- Expo ESLint configuration: passed.
- Vitest: 47 tests passed across domain/evidence/scoring, storage, the real React workspace provider, and render recovery.
- Playwright: 21 acceptance tests passed across 1440×1000, 390×844, and 320×780 viewports.
- Expo SDK dependency check: dependencies up to date.
- Expo Doctor: 21/21 checks passed.
- Expo web production export: passed; output stays local in ignored `dist/`.
- Dependency audit: 13 moderate entries; zero high/critical. **Not a clean audit.** See `SECURITY.md` for the two underlying advisory chains and unresolved compatibility constraints.

The browser journeys exercise welcome, demo labeling, score explanation, AI findings, category filters, graph focus/zoom/drag/fit, accessible relationships, evidence sources, Map/List, task completion/reopening, personal unassessed states, selection/removal, persistence/reload, and confirmation/clearing. They assert no horizontal control overflow, no main-journey console errors, and no background third-party requests. Other cases test keyboard activation, modal focus containment/restore, Escape, long company names, empty search results, missing policy sources, and storage write errors. External source/control URLs are tested with intercepted HTTPS navigation; no provider settings are changed.

The documented `npm run web -- --port 8081` command started the Expo development server, and its welcome screen was inspected in the in-app browser. Expo attempted an optional `simctl` probe and logged that Xcode tooling was unavailable; the web app still loaded without Xcode.

Desktop Overview and map, mobile Overview, and narrow evidence-panel screenshots were opened and visually inspected. Graph-specific screenshots and long-label layouts were also inspected at mobile widths. Automated drag and fit-to-view checks passed at all three widths.

## Remediation verification

The remediation suite adds browser-back mode protection, rendered pressed/current/disabled state checks, persistent search labeling, measured 24px minimum relationship gaps and canvas heights at 1–3 companies, real two-tab update/deletion flows, and suppressed external navigation. Provider tests cover transient failed-save reloads, delayed deletion events, clearing all site storage, and prevention of write echoes or silently renewed consent. Dataset regressions reject evidence wired to another company and verify independent sample AI provenance. The demo scores remain 78 (AI, 4/5 coverage) and 48 (overall, 6/8 coverage).

Final single-company, multi-company, long-name, and grouped-map screenshots were inspected, including 320px and 390px layouts and the desktop map. Formatting, TypeScript, lint, unit tests, fresh web export, and `git diff --check` passed. Expo dependency checking and Doctor were rerun; the audit still returns a nonzero status for the unchanged 13 moderate advisories. No forced fixes were applied.

All 20 brief items and implementation judgments are recorded in [REMEDIATION.md](REMEDIATION.md). The render boundary is tested for descendant render failures only; bundle-evaluation failures are not caught by it.

## Corrections made during verification

- Invalid URLs now return validation failures rather than throwing from `safeParse`.
- Map view/mode changes reset through keyed component state; modal callbacks avoid render-time ref mutation.
- Dialog Tab cycling is explicitly contained and Escape restores focus to the opening control.
- A bundled favicon removes the browser's missing-resource error.
- External-navigation test matching uses a URL regular expression, ensuring the test stays on intercepted destinations.
- Mobile header placement and narrow graph node widths were refined during screenshot review.

## Not verified

Native iOS/Android rendering, touch gestures on real devices, native storage, VoiceOver/TalkBack, Safari, Firefox, and actual signed-in provider controls. Chrome viewport emulation is not a native-device test. There is no deployment or real exposure scanner to test. The v0.2 results above supersede this historical baseline for local-file processing; future account integrations still require the separate work in `NEXT_STEPS.md`.
