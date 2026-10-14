# Verification history

## Classifier v2, preserved review choices and versioned evidence — 2026-09-27

The local changes implement the prune-list fix, anchored clause grammar, versioned inference projection, explicit refresh, six review/copy fixes and the sender-first overview. **The owner explicitly chose to keep the conservative rewrite** after the blind recall regression and incomplete independent coverage were reported. The requested blind sole-cause positive for every event row remains unmet; acceptance does not change that result. The code is reviewable locally; it has not been committed, pushed or deployed. The pre-existing layout edit was preserved.

### The result that must not be hidden

The 2026-09-20 fix was real on its reported marketing cases; this is a second iteration with a stricter test method. A separate fresh authoring session received only HOLDINGS class definitions and holdings copy, never the classifier patterns or older fixtures. It froze 82 synthetic subjects (56 positives / 26 negatives), with SHA-256 hashes and introduction measurements. On that set, the shipped classifier recognised **9/56 positives (16.1%)**, while this grammar recognises **3/56 (5.4%)**. False positives among the 26 negative subjects fell **2 → 0**. After these results were reported, the owner instructed “keep the conservative rewrite”; patterns were not widened to fit held-out misses.

The brief's **69% (29/42)** pre-addition result is an external corpus result from subjects not provided here; **86%** was in-sample for the extra rows. Neither is our measured accuracy or a population floor. Full per-signal precision/recall before and after, all 53 blind misses with traces, provenance, and residual limitations are in [CLASSIFIER_V2](CLASSIFIER_V2.md). No mailbox data was used. Making tuning loud does not make it impossible: easy held-out examples can still be authored; generated families and tier constraints reduce, but do not eliminate, that risk.

### Regressions and scope decisions

- The selection regression failed before the fix (`aria-pressed=true` after an untick and per-row Add), then passed. A reducer counter lives only in AppState, outside saved workspace data. New reads and Forget reset defaults; per-row Add/Reject, partial batches and cross-tab pruning preserve unticks. Two same-day reads are distinguishable. The selection-only patch was captured separately in `/private/tmp/privacy-map-classifier-v2-selection.patch`; no commit was made.
- The A–E ledger is append-only and hash-checked. Generated-prefix tests found one extra hole in the supplied brand-prefix stop list: `Rethinking FableNest: password reset instructions`. Adding Rethinking to that closed list preceded blind measurement. No exception restores signals after a list-mail marker.
- Negative tiers: **23 / 21 / 87** for tiers 0 / 1 / 2; **80** tier-2 negatives contain neither PROMO nor list-mail markers. **19,314 generated matrix cases** and **1,665 in-clause remainder cases** passed with zero failures. Negative outcomes are asserted through inferHoldings as EMAIL/LIKELY only. Metamorphic rules are scoped to non-event prose; colon and dash deliberately differ for identifiers/brands. Every event row has three authored variants and sole-cause coverage; those authored checks are not blind recall evidence.
- The user-authorized implementation brief explicitly specifies both behavior decisions: **FN105 changes TRANSACTION → BULK**, and **Here is your receipt stays TRANSACTION via T9**. Both are tested and documented in AGENTS.md. This records the requested behavior, not a separate sign-off that never occurred.
- Missing classifierVersion normalizes to 1 without changing signals, source/count/read date, domain, confirmation, rejection ledgers or task progress. Presentation passes filtered inputs to the unchanged holdings mapping, also covering map groups and line weights. Old billing/postal signals cannot mint those estimates. Explicit re-import confirmation refreshes evidence without removing the company or its tasks. Keeping old evidence adds no rejection. Mixed stale/over-cap batches still fail atomically; a refresh alone is allowed at capacity.
- The overview leads with retained sender breadth, message concentration, exact public-catalog links and **Ask companies what they hold**. Counts explain their retained-read denominator and exclude password rows. Policies, excerpts/dates, official actions and dated breach history remain separate from personal inference. Holding-count overlap is disclosed, singular “lacks” is correct, setup points to Suggest again, and BULK evidence no longer claims a matched subject event.
- The existing empty tracked `tests/zz-probe2.test.ts` caused a no-suite failure and was removed. Parser/browser fixtures containing bare stems or trailing synthetic prose were changed to explicit events or bracketed sentinels where the test concerns parsing, persistence or geometry. Bare stems remain negative tests. The first browser run was **153/156**: all three failures were one graph fixture's bare Your invoice; changing that fixture to Your invoice is ready preserved the stricter classifier.

### Executed checks

| Check                                       | Result                                                              |
| ------------------------------------------- | ------------------------------------------------------------------- |
| TypeScript (app, browser tests, unit tests) | Passed                                                              |
| ESLint                                      | Passed, no warnings                                                 |
| Vitest                                      | **262 passed / 25 files**                                           |
| Chrome production-build journeys            | **156 passed** (52 at each 1440×1000, 390×844, 320×780)             |
| Expo dependency check                       | Passed, supported versions aligned                                  |
| Expo Doctor                                 | **21/21 passed**                                                    |
| Web production export                       | Passed as part of the final browser run                             |
| npm audit --omit=dev                        | **13 moderate; 0 high/critical**, unresolved; expected nonzero exit |
| Provenance commit-history check             | Passed locally against current complete history; hosted CI not run  |
| npm run format / git diff --check           | Completed / clean                                                   |

Expo's online checks found new supported patches: expo ~57.0.25, expo-linking ~57.0.11, expo-router ~57.0.23. These existing dependencies were aligned through expo install, preserving the lockfile; no runtime dependency was added. An npm-cache permissions failure was resolved using a temporary task-specific cache, without changing the user's existing cache.

In the captured classifier gate run, 20,000 classifications took **38.7 ms**; a 16 KiB digit-run input took **0.0145 ms median**. These are host timing measurements, not throughput guarantees. Screenshots for Import and Overview were generated and visually inspected at all three widths, with no horizontal overflow. Narrow action controls wrap; the primary request action was moved immediately after sender breadth so it is visible earlier. Screenshots are under ignored `test-results/classifier-v2-pruning-pres-9d01e-o-public-facts-and-requests-{desktop,mobile,narrow}/`.

No Signal enum, signalStrength, signalRank, holdings mapping, public dataset or demo score change was made. Demo sample-1.0 remains 48 / 78 with 6-of-8 / 4-of-5 coverage; personal score remains null. The new browser flows assert local-only requests, exact catalog policy presentation, preserved unticks, and old-record refresh without lost decisions. Existing provider tests retain schema/quota failure guards that preserve mounted state and disk copies while saving pauses.

Native devices, real-device touch, VoiceOver/TalkBack, Safari, Firefox, live Google OAuth and non-English mail remain unverified. No real inbox, browser cookies or ad profile was accessed. The independent recall regression and missing blind per-row coverage remain documented limitations of the accepted rewrite; passing engineering checks does not establish population accuracy or complete the missing independent coverage.

## Precision, mail-file access and recovery — 2026-09-20

All five items in the precision brief are implemented together. The actual starting point was **200 unit tests / 20 files and 138 Chrome cases**, following the import-flow work, not the brief’s older 183/126 baseline. Existing REMOVE already recorded rejections and was not duplicated. Work remains uncommitted; the brief’s final no-commit condition and repository convention take precedence over its request for separate commits.

### Reproduced classifier defect and the coverage gap

Before changing the classifier, the seven reported marketing subjects were added as separate tests asserting both signal and inferred holdings. All seven failed; the complete first classifier run was **9 failed / 7 passed**. The baseline really inferred postal-address/billing/account holdings from promotional subjects. The brief reports four earlier review rounds missing this defect. The verified gap in the repository was that classification fixtures exercised transactional phrases, without a labelled marketing-negative set or mixed transaction/promotion cases. Passing those earlier suites was not evidence of precision.

The new synthetic corpus has **73 subjects: 30 positives, 35 marketing negatives and 8 adversarial real-event/promotional-suffix cases**. Brand names are invented, and no mailbox or personal messages were used. Pure phrase-shaped positives plus a negative marketing gate now prefer BULK when uncertain. The promotional-suffix exception only accepts a concrete shipping/payment event before a delimiter; a marker in the event clause or an ambiguous policy/signup phrase still returns BULK. No signal enum, priority, strength or holdings mapping changed.

| Corpus metric                                                 | Before            | After            |
| ------------------------------------------------------------- | ----------------- | ---------------- |
| Shipping/transaction false positives on 35 marketing subjects | 18                | **0**            |
| Any non-BULK false positives on those 35                      | 30                | **0**            |
| Correctly classified true positives                           | 29/30 (**96.7%**) | 30/30 (**100%**) |
| Correct adversarial cases                                     | 7/8               | **8/8**          |
| Reported seven marketing subjects yielding EMAIL/LIKELY only  | 0/7               | **7/7**          |

These are measured corpus results, not general-population accuracy or authenticated mail. Existing confirmed records cannot be reclassified without the discarded subjects; the per-domain Suggest again path lets users deliberately remove, reconsider, re-read and confirm affected domains.

### Tracker measurements and invariant checks

The unchanged snapshot has **32,537 site/tracker entries; 15,377 (47.3%) have one leading www prefix**. Normalizing that prefix adds **5,500 distinct previously unreachable pairs** after deduplication. Other subdomains, uppercase, suffix lookalikes, and trailing-dot differences remain unmatched. A normalized bare TLD cannot become a valid edge. Untrusted edge validation still checks every binding. The index is built from a validated private copy and exposes fresh edge objects; caller mutation cannot inject sites or owners.

The same warmed 20-call measurement used for both implementations: unmatched `unlisted.example` **10.062 ms median / 10.394 ms max** before; five-match `ballotpedia.org` **59.881 ms median / 70.438 ms max** before. Both are **under 0.01 ms median** after. The brief’s historical 7-match/82.9 ms figure differs from this measured baseline. Timings exclude the one-time build and are not a performance guarantee; the regression spy verifies zero snapshot revalidations across 100 repeated matched/unmatched lookup pairs. No dataset refresh was run.

### Failure and consent verification

Bounded file sniff tests cover four-byte ZIP rejection, first-8,192-byte envelope detection, Thunderbird/Apple-shaped extensionless files, invalid text and single EML rejection, `.mbox` fallback followed by parser rejection, and abort during sniff. Chrome imports both extensionless fixtures into review and keeps the previous queue after invalid files. Real desktop exports have not been inspected. Official export docs were checked; Apple’s menu is **Mailbox → Export Mailbox**, not the brief’s File menu. The IMAP guidance notes full offline synchronization, subfolders and MBOX versus Maildir, and does not add app connections to providers.

Provider tests mount WorkspaceProvider **above** PageErrorBoundary, then fail a save-effect snapshot through both a throwing serializer and a real Zod rejection from SavedSchema. The tree remains mounted, current selections/import metadata survive, saving pauses, the visible notice explains the failure, and disk stays unchanged. Additional tests cover initial restore, explicit save/reload and cross-tab snapshot failure. A DOMException exposed why checking only `instanceof Error` missed quota failures; quota is now recognized by its error name across realms. Full-storage copy names concrete ways to reduce saved data. Explicit consent revocation still removes a wider old copy if its narrower rewrite fails.

Reducer tests validate ADD/REMOVE/ACTION/AUDIT_REPORT/BREACH_CHECK_RUN/ADOPT results, reject malformed adoption/restoration/events, and retain the last valid session on rejection. Mail and password-origin rejection round trips remove only one domain from both ledgers, preserve the other decisions and checks, do not auto-add, and re-enable only the next read. Existing import scope still determines what reaches disk; provider tests verify saved reversals and session preservation. The UI labels the current saving scope and paginates the ledger.

No dependency, package-lock, persisted schema field, check id, consent tier, dataset, graph relationship validator/builder, holdings mapping, score or network capability changed in this task. Existing app tests retain personal score null and fictional sample-1.0 scores/coverage. Local browser cases reject third-party or body-bearing requests. File import never loads Google.

### Executed checks

| Check                                 | Result                                                                        |
| ------------------------------------- | ----------------------------------------------------------------------------- |
| `npm run typecheck`                   | Pass, all three configurations                                                |
| `npm run lint`                        | Pass                                                                          |
| `npm test`                            | **237 passed / 24 files**                                                     |
| `npm run test:e2e`                    | **150 passed**: 50 cases at each required Chrome width, final run 2.1 minutes |
| `npm run build:web`                   | Pass, run by the browser suite                                                |
| `npx expo install --check`            | Dependencies up to date                                                       |
| `npx expo-doctor`                     | **21/21 passed**                                                              |
| `npm audit --omit=dev`                | **13 moderate, 0 high/critical**; exits 1, unchanged baseline advisories      |
| `npm run format` / `git diff --check` | Pass                                                                          |

The first full browser run passed **147/150**. Its three failures were the same older graph-grouping fixture at each width: `Your delivery PRIVATE_SUBJECT` no longer met the shaped shipping rule. The fixture now states `Your package is out for delivery`; graph expectations and classifier precision gates were retained. Bare receipt/invoice/policy/welcome fixtures used to represent genuine events were likewise changed to full phrases; separate tests now explicitly require bare ambiguous words to remain BULK.

Import picker/error, per-domain recovery and tracker disclosure/rows were captured and visually inspected at **1440×1000, 390×844 and 320×780**. Text and controls fit, with no overlap or horizontal overflow. The singular rejection count was corrected during visual review. Screenshot paths are `test-results/precision-extensionless-Th-b344f-lain-text-do-not-replace-it-{desktop,mobile,narrow}/precision-import.png`, `test-results/precision-one-removed-doma-773ce--and-other-decisions-remain-{desktop,mobile,narrow}/precision-reconsider.png`, and `test-results/precision-www-public-sampl-08aff-n-with-exactness-disclosure-{desktop,mobile,narrow}/precision-{trackers,tracker-rows}.png`. Generated artifacts remain ignored.

Native, real-device touch, VoiceOver/TalkBack, Safari, Firefox, live Google OAuth, actual mailbox files and signed-in provider synchronization remain unverified. Nothing committed, pushed or deployed.

## Import review and map actions — 2026-09-20

See [IMPORT_FLOW](IMPORT_FLOW.md) for the original reproduction, selection rules, interaction counts and scope comparison. The user-reported empty review queue was reproduced before the fix with a synthetic all-BULK candidate; the rendered regression failed against the starting screen and passes now. The old mocked fixtures mixed in strong matches, so they did not detect this dead end. New browser fixtures cover all-Strong, mixed and entirely non-English/all-BULK subjects.

The brief's unticked weak default is preserved: all-Strong needs one Add tap, mixed/all-BULK needs Select other-email then Add (two taps). The old all-BULK screen had no default actionable add path, although showing weak matches and entering a matching filter exposed a four-action bulk workaround. There is no claim that every weak domain can start unticked and simultaneously be added by a single default Add tap.

| Check                                 | Result                                                                           |
| ------------------------------------- | -------------------------------------------------------------------------------- |
| `npm run typecheck`                   | Pass, all three source/test configurations                                       |
| `npm run lint`                        | Pass                                                                             |
| `npm test`                            | **200 passed / 20 files**                                                        |
| `npm run test:e2e`                    | **138 passed**: 46 cases at each of 1440×1000, 390×844 and 320×780 in Chrome     |
| `npm run build:web`                   | Pass, also run by the browser suite                                              |
| `npx expo install --check`            | Dependencies up to date after required SDK patch updates                         |
| `npx expo-doctor`                     | **21/21 passed**                                                                 |
| `npm audit --omit=dev`                | **13 moderate, no high/critical**; exits nonzero, unresolved baseline advisories |
| `npm run format` / `git diff --check` | Pass                                                                             |

The live Expo compatibility service required three newer patches than the starting workspace: expo 57.0.22 → 57.0.24, expo-constants 57.0.18 → 57.0.19, and expo-router 57.0.21 → 57.0.22. They were installed with `npx expo install`; package-lock was updated and no runtime dependency was added. The first install hit an existing npm-cache permission problem; a temporary writable cache completed it. The npm audit was initially rejected by automatic approval review; after the user explicitly approved disclosing dependency metadata to npm, it completed and was repeated after the patches with unchanged findings. No forced major-version audit fix was applied.

Unit tests cover rendered selection defaults/reset, all-weak selection, filtered pagination, deselected domains staying pending, cap blocking with no dispatch, equivalent batch/individual additions, removal/re-import suppression and consent-dependent persistence (including password provenance). Evidence invariant coverage includes both the graph relationship builder and rendered company details. Summary tests cover zero/one/many for all four holding classes and a saved login without an invented email holding. Native conditional branches are exercised in component tests only; this does not verify native devices.

The first browser run exposed a new-test color expectation error (ink versus the actual teal primary button) and a real 320px welcome-card overlap that blocked the secondary picker. The test now asserts the actual design color; the personal welcome card no longer uses flex sizing in the vertical layout. All four targeted 320px import/journey tests passed after those fixes. The browser suite retains the existing demo scores/coverage and source, storage, navigation, cancellation, inference-caption, table semantics and network protections.

Screenshots of the import screen, map and Overview were captured and visually inspected at all three widths. The mixed-fixture images are in `test-results/import-mixed-mail-has-an-e-0b1d6-d-adds-the-whole-chosen-set-{desktop,mobile,narrow}/mixed-{import,map,overview}.png`; the Strong and other-email fixtures have parallel screenshot sets. The 50-domain review is also captured. Controls and text fit at 320px; the 50-row test measures every rendered control at least 44×44 and reuses `noOverflow`. Semantic table, visible caption and compact confidence checks still pass. Screenshot/report artifacts remain ignored. The final browser run completed with **138/138 passed** in 2.0 minutes. Synthetic data only. Native, real-device touch, VoiceOver/TalkBack, Safari, Firefox, signed-in providers, and live Google OAuth remain unverified. Nothing committed, pushed or deployed.

## Sprints 3–5 partial delivery — 2026-09-13

Sprint 3 and the public tracker snapshot are implemented. The personal score is **not implemented** because the referenced v0.2 §§5–6 are unavailable. The real Gmail 403 reason and real Takeout layout remain outstanding; Sprint 5 was not started because Takeout is a prerequisite. See [SPRINT_3_5](SPRINT_3_5.md). Previous uncommitted Sprint 1/2 work was preserved; its actual baseline was 173 unit tests and 114 browser tests, not the 66-browser count in the supplied brief.

| Check                      | Actual result                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| `npm run typecheck`        | Pass for browser source, separate e2e config, and separate unit-test config                       |
| `npm run lint`             | Pass                                                                                              |
| `npm test`                 | **183 passed / 17 files**                                                                         |
| `npm run test:e2e`         | **126 passed**: 42 cases at each of 1440×1000, 390×844 and 320×780; Chrome, isolated local origin |
| `npm run build:web`        | Pass, run by the e2e command; two web bundles, JS approximately 2.7 MB                            |
| `npx expo install --check` | Dependencies up to date                                                                           |
| `npx expo-doctor`          | **21/21 passed**                                                                                  |
| `npm audit --omit=dev`     | Exit 1: unchanged **13 moderate / 0 high / 0 critical** entries; no forced downgrade applied      |
| `npm run format`           | Run                                                                                               |
| `git diff --check`         | Pass                                                                                              |

The first targeted browser run failed on a test locator that used “Close details” instead of the existing “Close panel” label. After correcting the test, all 12 new browser cases passed, then the full 126-case suite passed. Snapshot acquisition initially rejected overly small response/resource-array limits; the bounded parser was adjusted for the inspected upstream data, and the validated eight-record refresh completed before bundling. These were development failures, not claimed passing runs.

New unit/provider checks reject arbitrary answers and identity fields, answer/question mismatches, duplicate reports, old-consent report injection, incorrect ownership bindings and forged site/tracker/owner/revision edges. They verify report replacement/removal, private reports surviving ordinary remote updates, no implicit cross-tab consent widening, explicit renewal/reload, deduplicated holding weights and fixed demo results. Existing geometry, strict dataset, secret-retention, cancellation, failure and storage tests remain passing. Personal scores stay null; sample-1.0 stays 48 (6/8) and 78 (4/5).

New browser cases cover structured self-audit questions, skip and Couldn’t find it, USER_REPORTED / USER_SPECIFIC evidence, app-check/report count separation, session-only reload loss, updated saving consent, saved-answer reload/removal, separate ownership grouping, unchanged provenance with weighted lines, and the public request graph. They reject every third-party, non-GET/HEAD, or body-bearing request on the new local paths. External settings opening is intercepted while checking the exact reviewed URL and noopener/noreferrer/no-referrer properties. No account is inspected or provider setting changed.

Gmail keyboard tests use synthetic Google callbacks and intercepted Gmail responses. Focus follows Connect → Choose account → Cancel sign-in → Read → Cancel read → Read, and successful completion does not steal focus when the user has moved to Overview. The Gmail live region exists before its first message. Import progress/error, request-status and storage-notice live containers now mount empty before later content. `Filters` renders named option groups. The plural summary is corrected where the old defect survived the table redesign. Browser source no longer explicitly opts into Node types; separate tooling configs retain their needed types, and lint guards accidental Node globals in app code. None of this verifies actual screen-reader announcements.

Screenshots were captured by the full suite and visually inspected at all three widths for the changed Overview/checks, self-audit, ownership map/company line, weighted graph, public website requests, Settings saving disclosures and Gmail focus. The isolated screenshots and report live in ignored `test-results/` and `playwright-report/`; none contain real mail or credentials. Long domains wrap within the existing stable graph; controls remain inside the viewport. The four-company readability test still passes its unchanged limits: Overview 191 desktop / 192 narrow words; company 527 desktop / 529 narrow words, including the collapsed public-context section.

The public source review used real, signed-out official pages and the official LinkedIn PDF, plus the public Tracker Radar source/licence/data model. Ownership support covers only three catalog parents. The bundled public snapshot is real data (eight US trackers, 32,537 example-site pairs, retrieved 2026-09-13 at upstream revision dated 2026-08-28); personal selections and self-audit answers used in tests are synthetic. Browser tests against it do not verify a current live website, actual account holding, or personal transfer. Its CC BY-NC-SA 4.0 terms are documented separately from the app licence.

Still unverified: native, real-device touch, VoiceOver/TalkBack, Safari, Firefox, live Google OAuth/403/1,000-message reading, signed-in Google/Meta settings, and real provider-export layouts. No runtime dependency, package-lock change, commit, push, merge or deployment was added.

## Sprint 1/2 · implemented subset · 2026-09-13

Navigation disclosure, the workspace check registry, and explicit saved-login CSV import are implemented in the existing repository root. The package remains 0.4.1; no dependency, commit, push, or deployment was added. The table redesign was already present at baseline `487f5ba` (146 unit tests / 66 browser tests). The brief's older baseline counts were not used to discard existing checks.

### Diagnosis and scope

Before editing navigation behavior, all 12 desktop cases in the mocked Gmail matrix were recorded in [SPRINT_1_2](SPRINT_1_2.md). Ordinary navigation preserved confirmed companies and pending suggestions. Full reload deliberately lost import-only selections without the second saving choice. Leaving Gmail disposed the temporary token. H1/H3 were reproduced; H2's suggested in-app queue loss was not reproduced. H4/H5/H6 were not reproduced. The change therefore explains the existing lifetime and offers saving options without enabling them automatically.

App navigation/source buttons show a pre-exit panel. Browser Back uses the inline pre-navigation disclosure and preserves the queue; it is not trapped by that custom panel. Reload/close requests a browser-native warning where supported. Browser policies can suppress beforeunload dialogs, so no universal interception claim is made.

The registry has 13 navigable kinds and records only operations actually completed. CSV import selects URLs only, uses strict source/signal binding, and gives ACCOUNT/LIKELY with the required saved-login basis. All source-specific observations remain separate from policy. Plain Remember and older mail-only v2 consent do not save the new source or check history. Renewing the second choice is explicit. Cross-tab adoption preserves private credential-derived selections, action progress, and pending suggestions; old-scope snapshots exclude those details.

**Incomplete requirements:** no failed real Gmail response reason was available, so the rate-limit brief's pre-code stop condition remains unsatisfied and API/retry code is unchanged. No live 1,000-message Gmail read was run. No real Takeout export path was supplied for the required layout inspection, so the Takeout reader and its holdings are not implemented. The registry leaves it Not run. See [CHECKS](CHECKS.md) for planned scope and exclusions. This is not a completed two-sprint delivery.

### Executed verification

| Check                                  | Result                                                      |
| -------------------------------------- | ----------------------------------------------------------- |
| `npm run typecheck`                    | Passed                                                      |
| `npm run lint`                         | Passed                                                      |
| `npm test`                             | 173 passed across 15 files                                  |
| `npm run test:e2e -- --max-failures=3` | 114 passed across 1440×1000, 390×844, 320×780               |
| `npm run build:web`                    | Passed as part of the browser-test command                  |
| `npx expo install --check`             | Dependencies up to date                                     |
| `npx expo-doctor`                      | 21/21 passed                                                |
| `npm audit --omit=dev`                 | 13 moderate; no high or critical; unresolved, exits nonzero |
| `npm run format` / `git diff --check`  | Passed                                                      |

The audit and compatibility commands used the workspace npm cache. No forced package downgrade or new runtime dependency was introduced. Tests use synthetic fixtures and intercepted Google responses on the isolated `127.0.0.1:4173` Chrome preview. They do not access the user's active localhost tab, real password files, real mailbox, or export contents.

New coverage includes the navigation matrix at all three widths, pending-queue warning/recovery, browser Back, CSV header variants and chunk boundaries, skipped credential values, URL exclusion and deduplication, malformed/capped/cancelled reads, exact source provenance, zero import requests, actual check transitions, unrun-check navigation, and explicit renewal/revocation of legacy saving consent. The previous tests remain, with shared mocked Gmail helpers and explicit acknowledgement of the new navigation panel. Personal null scores, fictional 48/78 scores, and bundled NOT_RUN validation remain covered.

### Readability and visual review

The same four-company synthetic mail fixture and whole rendered-body text measurement are retained. The new registry adds 18 words to Overview compared with the table-only version; company terminology now covers non-mail imports.

| Screen / width           | Before table redesign | Table-only baseline | Current sprint |
| ------------------------ | --------------------: | ------------------: | -------------: |
| Overview · 1440px        |                   435 |                 173 |            191 |
| Overview · 390px / 320px |                   435 |                 174 |            192 |
| Company · 1440px         |                   561 |                 512 |            510 |
| Company · 390px / 320px  |                   561 |                 514 |            512 |

The overview summary remains 136/137 words. The whole page remains above the brief's approximate 150-word goal, with the new check controls included; this deviation is recorded rather than changing the measurement boundary. One visible inference caption per table, qualified confidence/basis rows, and per-incident breach inclusion disclaimers remain intact.

Screenshots of import, exit warning, review queue, company source/holdings, map, overview/check summary, checks route, and Settings saving consent were captured at all three widths in the ignored `test-results/` folder. The changed screens were visually inspected, including scrolled holdings and check-summary sections. No horizontal overflow was found. Existing semantic-table, 44px-control, and responsive checks still pass. New controls reuse the existing colors; the preceding contrast measurements still apply.

Native, real-device touch, VoiceOver/TalkBack, Safari, Firefox, live OAuth, Gmail throughput, and real Takeout/CSV exporter files remain unverified.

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

## Front-page public record update · 2026-09-27

The brief described an older 237-test/150-browser-case baseline. The accepted conservative classifier had already raised that to **262 tests / 25 files and 156 Chrome cases**. This work preserves that classifier, its held-out corpus, the pure holdings rules, the storage adapter and the user's existing layout edit byte for byte. No new dependency, runtime data source, saved candidate/workspace schema or consent version was introduced.

### Reproducible before/after measurements

`e2e/front-page.spec.ts` uses a **synthetic 52-company workspace: 46 BULK, 6 stronger, 2 catalog matches**. It is not the four-company fixture or the fictional demo and contains no real mailbox/account. Public real domains serve only as exact-match inputs to the bundled snapshot; the remaining 42 are invented `.example` senders. In this particular fixture, eight companies match nine reports (eight verified, one unverified), dated 2008–2021. The brief's illustrative nine-company/eleven-report total was not copied into the app or fixture assertions. Source review raises the two selected catalog companies with reviewed facts from one to two; catalog-wide reach rises from one to seven mail-reachable services, including Spotify.

Words count the entire rendered body, including navigation and captions, at the same viewport and session-only settings. The bound remains **strictly less than 435**, and every report page is checked.

| Fixture        | Width | Before | After, first report page |
| -------------- | ----- | ------ | ------------------------ |
| 52 companies   | 1440  | 339    | 295                      |
| 52 companies   | 390   | 340    | 297                      |
| 52 companies   | 320   | 340    | 297                      |
| Four companies | 1440  | 350    | 175                      |
| Four companies | 390   | 351    | 175                      |
| Four companies | 320   | 351    | 175                      |

The front page removed sender concentration, transaction-pattern counts, overlapping inferred-holding totals/table, repeated caveat paragraphs, per-catalog-company navigation buttons, the check ratio and the empty personal AI link. It replaces those with contact framing, explicit company incidents, reviewed-policy gaps and request status. The main table pages three incidents at a time; no disclaimer is shortened or shared across incidents. “Done by you” replaces the brief's proposed “have been asked,” which the app cannot verify. Inferences remain on company/import/map detail. Trackers stay per company with an explicit sample count or no-match button, never a headline ranking.

### Boundary and layout checks

- Unit checks render verified/unverified text, all four desktop columns (two merged mobile columns), per-incident disclaimer counts, exactly one source/retrieval attribution, visible framing above the table, and `identityMatched: false`. Counts and singular/plural wording are covered at 0, 1 and many, excluding unselected reports and unrelated tasks. All six newly reviewed facts have official URLs, excerpts, fixed dates, applicability and limitations; old dates and task IDs remain intact.
- File parsing checks split chunks, unordered dates, per-domain min/max, excluded senders, non-English BULK, date order across strengths, missing dates last, malformed sidecars, stale batch rejection, state pruning and **absence of dates from saved JSON both before and after confirmation**. Gmail rejects envelope-month metadata. Browser tests also reload saved non-English results and find no ranges. The accepted classifier tests still include conservative held-out limitations; this task does not retune recall.
- The 52-company browser test checks every incident page, word budget, semantic table headers, visible framing, no horizontal overflow, controls at least 44×44, no unexpected network requests, Advanced Gmail, and ten-node pagination of the 46-company group while Map view remains selected. Existing Gmail/mock navigation and 13-check registry tests remain active.
- A separately rendered **12-row incident table** from the production component was opened in Chrome at **320×780**: document width and scroll width both 320px, 12 body rows, two columns, visible caption, and zero controls below 44×44. This isolates the full-table wrapping requirement from Overview pagination; the screenshot is `/private/tmp/privacy-map-12-incidents-320.png`.
- Demo `sample-1.0` remains 48 / 78 with coverage 6-of-8 and 4-of-5. Personal scores remain null. Native-device behavior has not been verified.

### Artifacts and verification

Before/after 52-company screenshots and word-count logs are in `/private/tmp/privacy-map-front-page-{before,after}-{overview,import}-{1440,390,320}.png` and corresponding `*-before.log` / `*-after.log`. The full suite captures the three viewports in ignored `test-results/`. A final six-case screenshot rerun, also passing, preserves that report and writes `front-page-overview-52.png`, `front-page-incidents-52.png` (incident detail), `front-page-import-52.png` (sort/selection controls) and `front-page-import-row-52.png` (envelope date visible) under `/private/tmp/privacy-map-front-page-visuals/`. Only synthetic contact history was used.

Final verification: **276 unit tests / 27 files**, **162 Chrome cases** (54 each at 1440×1000, 390×844 and 320×780), all three typecheck configurations, lint, web build, Expo compatibility check and **Expo Doctor 21/21** pass. `npm audit --omit=dev` reports the unchanged **13 moderate / 0 high / 0 critical** dependency advisories. `npm run format` and `git diff --check` pass. Nothing was committed, pushed or deployed.

The 52-company report pages measure **295 / 280 / 284** words on desktop and **297 / 282 / 286** on both mobile widths; all are below 435. Four-company company-detail counts remain below their unchanged 561-word budget (527 desktop, 529 mobile). Initial browser failures were stale assertions for removed Overview text/check links and an incorrect expected count for this new synthetic fixture; they were corrected to assert the new locations and the actual snapshot. One transient Chrome navigation timeout passed on targeted rerun and in the full final suite. Screenshots were visually inspected at all three widths.
