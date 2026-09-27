# Privacy Map v0.2 Part A — independent review prompt

**Newest review scope, 2026-09-13:** [SPRINT_3_5](SPRINT_3_5.md) records completed Sprint 3 and tracker work, plus the missing scoring specification, Gmail reason, and real Takeout prerequisites. Review all uncommitted/untracked work, including the earlier Sprint 1/2 additions. Critically test the audit enum/question binding, USER_REPORTED evidence, separation from RUN/score/holdings, version-3 consent projection and remote updates; source-bound catalog ownership and unknowns; deterministic graph geometry and independent width/provenance channels; exact public request/owner/revision binding and CC BY-NC-SA attribution. Confirm the tracker refresh is manual only and no new path makes background third-party requests. Inspect Gmail focus after removed controls and persistent live-region DOM, without claiming screen-reader or live-OAuth validation. Check the newest QA results and limitations. The personal score and Sprint 5 are **not implemented**; do not accept a review claiming the entire brief is done. No dependencies, commits, pushes or deployment added.

**Current review scope, 2026-09-13:** the working tree also contains a partial Sprint 1/2 implementation. Start with [SPRINT_1_2](SPRINT_1_2.md), [PASSWORD_IMPORT](PASSWORD_IMPORT.md), [CHECKS](CHECKS.md), and the newest QA entry. Review all tracked and untracked changes. The navigation diagnosis was recorded before changing behavior. Critically inspect CSV byte selection and secret lifetime, malformed/chunked inputs, origin/signal binding, the ACCOUNT/LIKELY-only credential rule, real-operation check transitions, and strict v2 consent projection/renewal including cross-tab private progress and rejections. Check browser Back and reload separately from app-button navigation. Personal scores and bundled NOT_RUN validation must remain unchanged. The Gmail reason-code and real Takeout-layout prerequisites are outstanding; neither implementation nor a live 1,000-message read is claimed. The package version remains 0.4.1 and dependencies are unchanged for this sprint. Historical assertions below about unchanged pipeline/storage apply only to the prior table update, not these later authorized changes.

Historical handoff: the body below describes v0.2 Part A. The user subsequently authorized v0.3 Gmail access and v0.4 mail-derived holdings, public company breach comparison, request templates, bulk review, and map/overview changes. Start a current review with [HOLDINGS](HOLDINGS.md), [BREACHES](BREACHES.md), [REQUESTS](REQUESTS.md), [GMAIL_SETUP](GMAIL_SETUP.md), the latest [QA](QA.md), and [SECURITY](../SECURITY.md), then inspect the complete working tree including untracked files. Include the new domain modules, breach snapshot/refresh script, parser/reducer/storage changes, cards/routes, and v0.4 unit/browser tests. Critically test inference/policy separation, exact domain/source binding, false identity matching, consent projection, stale/over-cap atomic batches, guessed mailto safety, and mobile geometry. The earlier no-Gmail/no-breach scope below is historical, not a prohibition against later user authorization. Personal scores remain null; no commit, push, or deployment has been performed.

The current v0.4.1 update replaces repeated inference prose with responsive semantic tables. Review `DataTable` and its web variant, `HoldingsTable`, the overview summary, company holdings, breach attribution, and the short display bases in `lib/presentation/holdings.ts`. The deliberate rule is now one visible top caption per inference table plus confidence and qualified wording on every row; breach inclusion disclaimers remain per report. Verify mixed-confidence aggregation, the 720px breakpoint, caption accessibility, unchanged domain/pipeline/storage code, and the measured word-count reduction. The latest QA entry records 146 unit tests, 66 browser tests, contrast calculations, compatible Expo patch updates, and unresolved limitations.

You are an independent engineering reviewer. Critically review the actual Privacy Map implementation described below. Treat this handoff as the implementing agent's report, not proof that the implementation is correct. Inspect the source, reproduce behavior, question design decisions, and identify gaps in both the code and its tests. Do not give a reassuring summary based only on passing tests.

Review first. Do not change application code, commit, push, merge, deploy, connect accounts, or implement Part B. Use synthetic mail fixtures only. If you cannot access the current implementation or run a check, say exactly what is missing and limit your conclusions accordingly.

## 1. Repository and review scope

Local repository root: `/Users/zaighamkhan/Documents/GitHub/privacy-map`.

At handoff preparation, the branch was `main`; HEAD was `b1ee213` (`First version of the app`). The v0.2 implementation was uncommitted and included new, untracked files. No commit, push, merge, or deployment was performed for this work. These are point-in-time observations; inspect the current state yourself.

**The reviewer needs the complete current working tree, including untracked files.** A GitHub link or ordinary `git diff` alone may omit the new implementation. If you receive only the committed v0.1 tree, you cannot review the described v0.2 feature. Ask for the missing code rather than reviewing an imagined implementation.

Confirm the root before proceeding. Do not create another `privacy-map` folder inside it. Application routes, components, libraries, package manifests, assets, scripts, tests, and documentation belong directly in this root. No Supabase/backend scaffold was added.

Start with:

```sh
git rev-parse --show-toplevel
git status --short
git diff --stat
git diff
git ls-files --others --exclude-standard
```

Read `AGENTS.md`, `README.md`, `SECURITY.md`, `docs/IMPORT.md`, `docs/QA.md`, `docs/REMEDIATION.md`, `docs/SOURCES.md`, `docs/SCORING.md`, and `docs/NEXT_STEPS.md`. Read the new files explicitly; they will not appear in an unstaged diff of tracked files.

The user's original v0.2 brief was supplied outside the repo at `/Users/zaighamkhan/Downloads/PRIVACY_MAP_V02_BUILD_BRIEF.md`. Read it if provided. Its absence must be disclosed; this handoff summarizes the implemented scope and key requirements but should not be treated as a verbatim replacement.

## 2. Problem statement and product context

The user wants to understand: “Where is my personal data, and which companies might have it?” A manually assembled company list is an incomplete starting point because users forget accounts and services. Gmail was identified as a useful first source of clues.

The existing v0.1 app provides a manual company workspace, a relationship map, selected sourced policy statements, self-reported privacy tasks, and a clearly fictional demo. It has a 12-service real catalog and a separate 20-company fictional demo. Six selected public policy facts for Gmail, Proton Mail, and Spotify were reviewed in the earlier work; other catalog entries remain unknown/unreviewed. Do not confuse these historical source reviews with a new comprehensive review of the policies.

The baseline already included responsive navigation, searchable/filterable map and list views, graph focus/pan/zoom/fit, evidence dialogs, official control links, task completion/reopening, optional local persistence, and documented v0.1 remediation. These are existing capabilities to protect from regression, not all new v0.2 work. `docs/REMEDIATION.md` records the earlier review history.

The v0.2 solution is to let users select a Google Takeout Mail MBOX export locally, extract sender-domain suggestions, show why each appeared, and require individual confirmation or rejection. This helps identify companies worth investigating. It does **not** answer exactly what those companies currently hold.

Keep five meanings separate:

1. Added by you: an explicit user selection.
2. A general published policy statement.
3. Found in your own export: a trace in the supplied file with authenticity limitations.
4. A fictional demonstration.
5. A check that has not run.

A sender trace does not establish a verified account, current data holding, transfer, breach, broker listing, AI exposure, or inclusion in model training. Messages can be spoofed, forwarded, or altered. “Strong” describes a subject-pattern match, not verified authenticity.

## 3. Authorized scope and deliberate deferrals

The approved implementation is **Part A only: local footprint import**. The brief explicitly requires Part A to pass tests and be merged before Part B begins. That prerequisite has not been satisfied by a merge, so the personal scoring model remains deferred in writing.

Personal scores remain null/unassessed. The existing fictional `sample-1.0` scoring behavior remains intact; its documented AI example is 78 and overall example is 48. Import confirmations and action completion must not change those calculations or create a personal score. No `personal-1.0` implementation is claimed.

No Gmail API integration, OAuth, login, API key, live scan, AI/search integration, breach lookup, broker lookup, automated removal, analytics, notification system, or backend was added. Import adds no network calls and no new direct runtime dependency. Existing explicit official source/control links remain available and must retain HTTPS, `noopener`, `noreferrer`, and no-referrer protections.

Do not flag deferred Part B as an accidental omission. Do critically assess whether Part A introduces models or claims that would make later evidence handling misleading.

## 4. Implemented user flow

- New `/import` route, reachable from Settings, setup, map, and personal overview.
- Plain-language Google Takeout instructions: select Mail only, request/download the export, unzip locally, and choose the extracted `.mbox` file.
- A visible statement before the picker says the file is read on this device and never uploaded. No Gmail credentials are requested.
- A visibly labeled web file input starts streaming parsing. The input value is cleared after selection so the filename is not retained in the page control.
- Visible progress with a polite live region, cancellation, errors, and a summary of messages/domains/exclusions/malformed records.
- Suggestions are grouped as Strong, Medium, or Weak with the signal reason and message count. Weak matches start collapsed. The review list initially shows up to 20 candidates, with a show-more control.
- Confirm/reject decisions are individual and explicit. Parsing alone does not change `companyIds`.
- Choosing another file replaces the pending review queue while preserving prior decisions. Re-import does not automatically re-add rejected domains, update already confirmed evidence dates, or invent cross-file message totals.
- Forget this import cancels reading and clears pending suggestions and the parse summary. It retains confirmed companies and rejection decisions. Clear all app data removes those too, but does not modify the original export or data held by companies.
- Demo mode cannot import personal files. Stale import controls are guarded and mode changes unmount/cancel reading. Native displays a web-only explanation instead of a functional file picker.

Review whether this is understandable and usable, particularly how much explanation precedes the picker and whether weak-match defaults, counts, limits, and clearing behavior can confuse a nontechnical user.

## 5. Parser and sender rules

New files: `lib/import/mbox.ts`, `lib/data/senders.ts`, and `lib/import/models.ts`.

The parser uses `File.stream()`, a stream reader, TextDecoder, 64 KiB processing slices, bounded line/header collection, and periodic event-loop yields. It does not call `file.text()` or assemble the whole export in one string. It recognizes canonical date-bearing MBOX `From ` envelope separators. Only From and transient Subject header values are collected; bodies and attachments are not interpreted or retained in application state. Raw byte chunks and bounded line prefixes necessarily exist transiently while scanning.

The brief says “only From headers” while separately requiring subject-based classification. The implementation deliberately reads Subject temporarily to satisfy classification, then discards it. This interpretation is documented and should be reviewed for privacy and requirement consistency.

Folded headers and common RFC 2047 B/Q encoded subject words are supported. Parsing is conservative about single ASCII mailboxes. Repeated/ambiguous From headers, unsupported address syntax, oversized headers/lines, and malformed input are rejected or counted as malformed. Unsupported/failed imports do not return partial results. Cancellation cancels the reader and cleanup drops parser references.

Signal rules, case-insensitive, in priority order:

| Class            | Trigger phrases                                                            | Strength / evidence confidence |
| ---------------- | -------------------------------------------------------------------------- | ------------------------------ |
| ACCOUNT_RECOVERY | reset your password; password reset; verify your email; confirm your email | Strong / DIRECT                |
| POLICY_NOTICE    | privacy policy; terms of service; terms of use; changes to our terms       | Strong / DIRECT                |
| TRANSACTION      | receipt; invoice; order confirmation; your order                           | Strong / DIRECT                |
| SIGNUP           | welcome to; thanks for signing up; your new account                        | Medium / CONDITIONAL           |
| BULK             | other or missing subjects                                                  | Weak / UNASSESSED              |

Within one file, domains are deduplicated, counts are accumulated, and the highest-priority signal is retained.

The built-in suffix set is `co.uk`, `org.uk`, `ac.uk`, `com.au`, `co.jp`, `co.nz`, `co.in`, and `com.br`. Unmatched domains use the last two labels. This is **not** the full Public Suffix List.

Mandatory delivery exclusions, including their subdomains, are:

```text
sendgrid.net sendgrid.com mailgun.org mailgun.net amazonses.com mailchimp.com
mcsv.net mcdlv.net sparkpostmail.com mandrillapp.com postmarkapp.com
hubspot.com hubspotemail.net salesforce.com exacttarget.com intercom-mail.com
customeriomail.com klaviyomail.com sendinblue.com brevo.com zendesk.com
notifications.google.com bounces.google.com
```

Exclusion runs before registrable-domain reduction so the Google notification subdomains are handled correctly. The implementation additionally excludes common personal mail hosts: Gmail/Googlemail, Outlook/Hotmail/Live, Yahoo, iCloud/Me, AOL, and Proton mail domains listed in `senders.ts`. This is a deliberate false-positive reduction with a recall cost; critically review it rather than assuming it was required by the brief.

Limits: a retained line is capped at 16 KiB, header collection at 64 KiB, candidate domains at 2,000 per file, and confirmed imports and rejection decisions at 2,000 each in workspace state. The per-file domain cap fails without partial results. There is no whole-file size cap and no claim of measured multi-GB performance. Check actual units, bounds, complexity, and behavior at/above these limits.

## 6. Models, provenance, and company handling

`lib/domain/models.ts` now allows non-demo OBSERVED evidence only within the local-import shape: USER_SPECIFIC scope, imported-ID prefix, null URL/excerpt, a retrieved/import date, and null reviewed/published dates. SIMULATED remains demo-only. The exact source-to-company binding is checked by relationship/workspace validation. Bundled personal datasets still reject imported observations.

`lib/import/workspace.ts` builds import evidence with ID `imported-${companyId}`, domain/class/count/date descriptions, and explicit authenticity/account/holding/transfer limitations. It never copies message text into evidence. Confidence describes the matching pattern, not account ownership. Null excerpts use the existing “No supporting excerpt available.” branch.

`IMPORTED_CANDIDATE` was added to relationship kinds and validation. Valid import provenance requires `from: 'subject'`, matching target/evidence ID, OBSERVED + USER_SPECIFIC + non-demo source, null URL/excerpt, and an import date.

After explicit confirmation, the company has its own USER_ADDED relationship and selection evidence, while import evidence stays attached separately. There is no subject-map edge for unconfirmed suggestions. Review the model carefully: the imported relationship kind also validates the attached provenance used for confirmed-node styling; the primary selection relationship remains USER_ADDED.

Only an **exact catalog service-domain match** reuses a catalog company ID. `spotify.com` can match Spotify; `google.com` does not inherit Gmail's policies. Otherwise the company lives in workspace state with a deterministic reversible hex encoding of its domain as ID, the domain as its name, parent “Not reviewed,” category Unknown, `isDemo: false`, and `reviewed: false`. The user can label its category. No policy facts, ownership, or external control URLs are inferred.

Discovered companies remain a third category of data, separate from both bundled datasets. Runtime validation checks uniqueness, canonical domains/IDs, selected-company ownership, confirmed evidence bindings, imported-only IDs, reviewed-versus-pending state, and action ownership. Selecting an existing manually added catalog service and then attaching import evidence preserves its manual selection origin for storage purposes.

New reducer events handle import result, confirm, reject, forget, and category changes. Removing a company removes its attached import metadata and local action progress. Counts and selected-company views now include discoveries. Examine all event paths, including restore/adopt boundaries, rather than relying only on TypeScript types.

## 7. Map, company details, accessibility, and usability changes

- Imported confirmations show a blue dotted graph line and a “Found in your own export” badge/evidence action. Manual selections use solid lines; fictional demo observations remain dashed. Legend and explanation copy were updated.
- Mixed category groups can contain both personal origins. A group with more than ten companies opens the category's list view. Review grouping semantics and large-list performance.
- Company details expose the user's selection evidence separately from import evidence. Discovered domains have editable user categories and explicitly unknown/unreviewed policies with no inferred links.
- Setup selected chips and overview/map counts include discovered companies. Overview no longer implies that no outstanding reviewed tasks means all discovered companies have been checked.
- The new import route has exactly one main heading. The touched setup/demo empty branch and missing-company branch now also provide a main heading for route focus.
- File picker labeling, polite progress announcements, modal behavior, and narrow layouts were tested. A clipped Import button on mobile was found and fixed by constraining its wrapping container.
- Shared StorageNotice now also renders inside both web and native panels, so a storage failure is not solely in an inert background while a dialog is open.
- Footer and Settings copy distinguish saving manual selections from saving import details. The graph's accessible subject label now refers to the selected company list.

## 8. Persistence, consent, conflicts, and failure handling

This is a central review area because a domain footprint is more sensitive than a short catalog selection list.

The new key is `privacy-map:personal:v2`. The saved record is strictly validated and contains version/consent metadata, selected IDs, action progress, and optional import metadata.

With **Remember only**, persistence includes manual catalog selections and their actions, with `rememberImports: false`. Import-only selections are excluded even when they match known catalog IDs. No import object is saved.

With the **second opt-in**, `rememberImports: true`, the record also retains confirmed imported selections, discovered domain records and user categories, confirmed domain/signal/count/import-date metadata, imported-only selection IDs, and rejected domains. The pending queue and parse summary always serialize as empty/null. Raw addresses, subjects, bodies, attachments, and filenames must never be persisted.

V1 records are not silently migrated or loaded when there is no valid v2 copy. A visible notice explains the old copy and starting fresh. Old records remain until explicit saved-data removal; removal clears both app-owned versions, not all browser storage.

Turning Remember off removes saved copies while keeping current memory. Turning import saving off rewrites a smaller manual-only record. If that rewrite fails, the app attempts to delete the wider record. If deletion also fails, it reports that failure; it cannot guarantee removal when browser storage denies it.

Ordinary save failures pause saving while preserving an older saved record. A best-effort boolean `privacy-map:save-failed:v1` sessionStorage marker carries the warning across reloads and keeps Remember off until explicit retry. If sessionStorage is blocked, that breadcrumb is unavailable. No claim is made that this limitation is fixed.

The provider wraps reducer dispatch to reflect queued edits in refs before React commit. Before saving or adopting a remote snapshot, it compares against the last synchronized persisted projection. Detected conflicts preserve the current session, leave the remote disk copy intact, and pause saving. Settings offers explicit reload-saved or save-current resolution. Reload warns that unsaved personal state, including imports, will be replaced.

Ordinary remote updates preserve private session imports and pending queues as appropriate, do not change active mode, and should not echo another write. Remote deletion or changed import-saving consent pauses saving and must not silently renew consent.

This is not transactional locking. localStorage has no atomic compare-and-swap across tabs; a write between checking and writing can still race. Review whether the UI accurately communicates the actual guarantees and whether any avoidable races or lost edits remain.

## 9. Files added and changed

New implementation/test/documentation files:

```text
app/import.tsx
components/MailImport.tsx
components/MailImport.web.tsx
components/StorageNotice.tsx
lib/data/senders.ts
lib/import/mbox.ts
lib/import/models.ts
lib/import/workspace.ts
tests/import-fixture.ts
tests/import.test.ts
e2e/import.spec.ts
docs/IMPORT.md
```

Modified existing files:

```text
app/company/[id].tsx
app/map.tsx
app/overview.tsx
app/settings.tsx
app/setup.tsx
components/EvidencePanel.tsx
components/Graph.tsx
components/Panel.tsx
components/Panel.web.tsx
components/Shell.tsx
components/ui.tsx
lib/domain/graph.ts
lib/domain/models.ts
lib/domain/workspace.ts
lib/storage/adapter.ts
lib/workspace-context.tsx
tests/storage.test.ts
tests/workspace.test.tsx
e2e/journey.spec.ts
package.json
package-lock.json
app.json
tsconfig.json
AGENTS.md
README.md
SECURITY.md
docs/QA.md
docs/SCORING.md
docs/NEXT_STEPS.md
```

This handoff, `docs/AI_REVIEW_HANDOFF.md`, is an additional documentation-only file created afterward. It does not change app behavior.

The application version was raised from 0.1.0 to 0.2.0. Expo Doctor identified current supported patch updates, applied via Expo install: Expo 57.0.20 → 57.0.21 and Expo Router 57.0.19 → 57.0.20, with corresponding transitive lockfile updates. React remains 19.2.3 and React Native remains 0.86.3. No new direct runtime dependency was added. TypeScript's configured ambient types now explicitly include Node and React so browser-test fixture Buffer imports typecheck.

Documentation now covers the import flow, evidence meaning, parser limits, actual stored fields, second consent, v1 rejection, URL/history leakage, concurrency/failure limitations, verification, and deferred Part B. No existing policy review dates were refreshed.

## 10. Reported verification — reproduce independently

Before implementation, the baseline passed 47 unit/provider tests and 21 browser journeys. The final implementation run reported:

| Check                      | Reported result                                                         |
| -------------------------- | ----------------------------------------------------------------------- |
| `npm run typecheck`        | Passed                                                                  |
| `npm run lint`             | Passed                                                                  |
| `npm test`                 | 83 tests across 5 files: 47 baseline + 36 new cases                     |
| `npm run test:e2e`         | 36 tests: 21 baseline + 15 new viewport cases                           |
| `npx expo install --check` | Dependencies up to date using online metadata                           |
| `npx expo-doctor`          | 21/21 passed after SDK patches                                          |
| `npm run build:web`        | Passed; also run through the browser-test script                        |
| `npm run format`           | Completed                                                               |
| `git diff --check`         | Clean                                                                   |
| `npm audit --omit=dev`     | 13 moderate, zero high/critical; nonzero exit because advisories remain |

Environment: macOS, Node 22.14.0, npm 10.9.2, Chrome. Browser viewports: 1440×1000, 390×844, and 320×780. The handoff writing itself did not rerun these behavioral checks; it records the preceding implementation verification in `docs/QA.md`.

New unit/provider cases cover streaming/folding, signal phrases and encodings, suffixes and exclusions, dedupe, malformed senders, a 2 MB body line, cancellation, explicit decisions, exact catalog mapping, strict provenance, separate persistence consent, v1 rejection, consent revocation including failed rewrites, session import preservation, and same-batch pending edit conflicts.

New browser cases cover review/re-import/Forget, weak matches, distinct evidence and null excerpts, discovered categories, saved domain-route reload, separate consent and revocation, cancelled pending streams on Cancel/Forget/unmount, demo guards, legacy notices, storage failure inside a dialog, and long-domain layouts. Existing journeys still cover demo/personal separation, graph interaction, task semantics, official-link protections, and two-tab updates/deletion.

The main import journey records requests and fails on external origins, non-GET/HEAD methods, or request bodies, covering ordinary same-origin uploads as well as third-party requests. Synthetic sentinels are checked against saved state and displayed evidence. **Review the adequacy of this assertion:** it is not proof against every possible data leak via URLs, headers, browser history, logs, later flows, or browser internals.

Import instructions, review controls, discovered-company details, and wrapped long-domain graph screenshots were opened and visually inspected. Ignored `test-results/` and `playwright-report/` contain local generated artifacts when available; their presence is not required to inspect source and rerun tests.

The audit report still identifies moderate dependency chains involving decode-uri-component/query-string/Expo Router and uuid/xcode/Expo tooling. The external brief mentioned 14 moderate entries, but actual before/after patch audits returned 13; docs retain the measured result. No forced audit fixes or unsupported stack downgrades were applied. Recheck current results rather than assuming this count is timeless.

For a fresh review copy use the supported Node version, install from the lockfile, and run:

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run test:e2e
npx expo install --check
npx expo-doctor
npm run build:web
npm audit --omit=dev
git diff --check
```

Browser tests require Chrome and use the local preview at `127.0.0.1:4173`; the script builds first. Package installation and online compatibility/audit checks require network access. Do not run `npm audit fix --force`. For manual use, run `npm run web`, open the printed localhost address, and go to Settings → Import mail export. No environment file or credentials are needed.

## 11. Known limitations and design choices requiring judgment

- The importer is a header classifier, not a complete mailbox/MIME parser or account verifier. Deliberately crafted or unusual MBOX boundaries can produce false suggestions. Subject phrases can occur in spam or negated text.
- English patterns, a small suffix list, conservative ASCII parsing, and delivery/personal-host exclusions miss genuine relationships and can misgroup senders on unfamiliar or private hosting suffixes.
- Counts and evidence describe one import. Already confirmed metadata does not automatically refresh on later imports. Rejection decisions survive reload only with separate import saving. Removing a company is not the same as rejecting its domain permanently.
- The user-facing name “company” may overstate what is known about a sender domain. Examine naming, category controls, evidence confidence, and the map's visual authority.
- Domain IDs are reversible, not anonymized. Opening a company can record its ID in browser history; reloading that route can send it to the local preview or a future host. Clearing app data cannot clear browser history or host logs.
- localStorage is unencrypted and readable by same-origin scripts and suitably privileged extensions/users. Second consent limits scope but is not encryption or access control. JavaScript cleanup is not secure erasure.
- No multi-GB benchmark or heap profile was performed. Inspect parser complexity, abort latency, domain caps, schema-validation overhead, and map/list rendering at high counts.
- Cross-tab detection has an unavoidable non-atomic check/write window in the current design. Determine whether further avoidable races exist and what consequence each has.
- Native iOS/Android import/persistence is unsupported. Native rendering, real-device touch, VoiceOver/TalkBack, Safari, Firefox, and signed-in provider controls have not been validated.
- The existing React boundary does not cover initial bundle-evaluation failures. The failed-save breadcrumb cannot work if sessionStorage is blocked. Neither is claimed solved.
- There is no independent review verdict yet. Passing the implementation tests is not a security certification, production-readiness guarantee, or proof of complete footprint discovery.

## 12. Critical review requested

Prioritize concrete defects and privacy failures over stylistic preferences. Inspect these areas independently:

1. **File privacy and resource use:** Can raw addresses, subjects, bodies, filenames, or domains escape through state, exceptions, logs, URLs, network calls, DOM values, storage, or remote content? Is the streaming/bounded-memory claim true on adversarial input? Test aborts during pending reads and CPU work, not only pre-aborted streams.
2. **Parser correctness and attribution:** Exercise arbitrary byte boundaries, CRLF/LF, folded/repeated/missing headers, malformed/encoded words, oversized headers, huge body lines, escaped/unescaped envelope-like content, odd mailboxes, suffix boundaries, and excluded subdomains. Show false-positive/false-negative examples that materially change the product's usefulness.
3. **Schema and evidence boundaries:** Try forged/mismatched discovered IDs, catalog/domain mismatches, duplicate decisions, unknown fields, demo contamination, invalid restored state, and evidence attached to the wrong target. Identify where enforcement relies on trusted callers rather than runtime validation.
4. **Consent and storage transitions:** Test manual selection before/after import, matching catalog imports, pending-only changes, confirm/reject/remove/re-import, each consent combination, reload, v1/v2 coexistence, quota errors, blocked reads/writes/deletions, and revocation failures. Verify exact disk contents after each transition.
5. **Multiple tabs and React timing:** Reproduce pending edits plus remote update/delete/clear, rapid same-batch dispatches, delayed events, changed import consent, failed-save recovery, and explicit conflict resolution. Separate known non-atomic races from fixable discarded edits or consent renewal.
6. **UI meaning and accessibility:** Can users distinguish the five evidence states? Does any wording or line imply verified ownership or transfer? Do groups and filters stay accurate? Is the picker reachable, progress usable, review manageable, and information understandable on narrow screens and with keyboard navigation? Are notices discoverable inside dialogs and main headings/focus reliable?
7. **Regression and testing quality:** Verify all original behaviors remain correct. Identify assertions that mirror implementation, can pass without the claimed protection, or omit relevant failure paths. Do not infer native/screen-reader/large-file support from Chrome viewport tests.
8. **Scope and maintainability:** Verify no hidden integration, new runtime SDK, weakened external-link protection, policy-date refresh, personal score, or mixing of discovered and bundled data. Assess whether the new reducer/provider/schema coupling and repeated validation are maintainable and performant for the stated limits.
9. **Requirement interpretation:** Evaluate the temporary Subject handling, exact service-domain matching, additional personal-provider exclusions, always-session-only queue, caps, and attached-import relationship design. Distinguish documented tradeoffs from actual noncompliance, and explain where a tradeoff is unacceptable.

Return a report with:

- An explicit verdict: ready for a limited local trial, ready to merge with caveats, or blocked pending fixes. State what you actually inspected and ran.
- Findings ordered by severity. For each give file and line, concrete reproduction/trigger, expected versus actual behavior, user/privacy impact, a minimal recommended fix, and an appropriate regression test.
- Separate sections for confirmed bugs, likely issues needing reproduction, accepted limitations/design concerns, and unverified areas. Do not present hypotheses as proven defects or bury reproducible bugs among suggestions.
- A Part A requirement assessment, a list of missing or weak tests, and the smallest prioritized follow-up plan. Explicitly state whether the current evidence supports the “never uploaded,” “separate opt-in,” and “nothing added automatically” claims.
- If you find no actionable defects, say so plainly while listing the remaining test and scope limits. Do not invent findings to appear critical, and do not merely repeat this handoff as your review.
