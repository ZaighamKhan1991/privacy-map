# Privacy Map · v0.4.1 with Sprint 3 and tracker updates

A small Expo Web app that shows what dated public records say about companies you select or discover from mail: reported company breaches, selected reviewed policy facts, and the unknowns. Mail is a trace of contact, not a verified account. Supporting mail-based estimates and data-request templates stay distinct from public facts. Includes a clearly labelled fictional demo; personal privacy is never scored.

## Run on your Mac

Use Node **22.14.0 or newer in the 22.x line**, or Node 24+. This project was developed with Node 22.14.0 and npm 10.9.2. `.nvmrc` is provided if you use nvm.

From the existing repository folder in Terminal:

```sh
npm install
npm run web
```

Expo prints a localhost URL, normally [http://localhost:8081](http://localhost:8081), and opens your browser. If it does not open automatically, copy the printed address into your browser. Press **Control+C** in Terminal to stop the server.

All project files are directly in this repository. Do not create another `privacy-map` folder inside it. File import and the demo need no environment file, account, API key, Docker, Xcode, or Supabase. Optional Gmail reading, behind **Advanced** on Import, needs a public Google OAuth client ID and Google consent; the client ID can be supplied on its setup screen or through the example environment configuration. Package installation needs internet. The app uses bundled assets; choosing Connect Gmail also contacts Google.

## What works

- **Guided self-audit:** three official account-settings destinations with yes/no and count-band answers only. Reports say **Reported by you**, never count as app-performed checks, and stay session-only until the updated saving choice. See [self-audit](docs/SELF_AUDIT.md).
- **Reviewed ownership:** an optional map grouping and company-page line for three source-reviewed catalog parents. Other owners remain unreviewed; ownership does not imply data sharing. See [ownership and graph](docs/OWNERSHIP_GRAPH.md).
- **Weighted map lines:** line width represents the number of inferred holdings, with Likely weighted above Possible. Provenance styles and stable geometry remain intact; the accessible list gives the counts.
- **Public website requests:** a separate company section compares exact domains (normalizing one leading www. in sample sites) with a bundled eight-tracker US sample from DuckDuckGo Tracker Radar. It describes public crawl requests, not your browsing or account disclosures. The dataset has **CC BY-NC-SA 4.0** terms; see [source, licence, and limits](docs/TRACKERS.md).

- **Saved-login import:** explicitly choose a password-manager CSV to extract site domains locally. A plaintext-password warning appears before the picker; usernames and passwords are never retained. Review each suggestion before adding it. See [password-file rules](docs/PASSWORD_IMPORT.md).
- **13-check registry:** Overview shows performed and unrun checks with navigable details. Only successful app-performed checks contribute to the run count; structured self-reports appear separately; this is not a privacy score. See [check scope](docs/CHECKS.md).
- **Import continuity warnings:** leaving the import screen explains pending suggestions, unsaved results, and temporary Gmail access, with a link to review saving options. Existing data survives ordinary navigation. See [the reproduced diagnosis and outstanding work](docs/SPRINT_1_2.md).

The Sprints 3–5 brief is partially complete: Sprint 3 and the public tracker snapshot are implemented. Personal scoring awaits the missing v0.2 brief §§5–6; the Gmail retry fix needs the real failing 403 reason; Takeout needs an inspected real export layout. Sprint 5 response readers and recipient edges depend on Takeout and have not started. Live Gmail 1,000-message verification remains outstanding. See [implementation status](docs/SPRINT_3_5.md).

- **Mail-file classification and access:** supported event clauses require a closed remainder grammar and compatible sibling clauses; list-mail markers always yield email-only clues. This is a conservative English heuristic, not a guarantee that all marketing is recognised or every real event is found. The independent synthetic corpus exposed substantial recall losses; see [classifier measurements](docs/CLASSIFIER_V2.md). The picker accepts extensionless Thunderbird files and the message file inside Apple Mail exports through bounded content checks. See [mail-file and IMAP guidance](docs/IMPORT.md).
- **Possible holdings from mail patterns:** compact, accessible tables with a confidence word and basis per row, plus one visible inference/not-verified caption. Mobile tables combine confidence into the first cell; no horizontal page scrolling. Signal unions preserve multiple clues per sender. See [holdings rules](docs/HOLDINGS.md).
- **Public company breach history:** local exact-domain comparison against 966 retained HIBP reports retrieved 2026-09-09, including explicit no-match results. It never checks your email address or establishes your inclusion. See [breach source and limits](docs/BREACHES.md).
- **Request your data / Request deletion:** generated placeholder templates for every personal company, with copy and email-draft controls. Suggested privacy contacts are unverified; nothing is sent by Privacy Map. See [requests](docs/REQUESTS.md).
- **Bulk review:** strong/medium mail suggestions start selected; weak mail and saved-login domains stay visible and unticked. Prune the selection and add once; select an entire filtered set or the other-email tier when needed. Stale or oversized batches add nothing. Removing an imported company suppresses its domain on later reads under the existing saving choices. **Suggest again** reverses one decision for the next import, without adding the company automatically. Personal maps default to possible-holdings groups above ten nodes; the overview leads with unknowns and a next request.
- Optional **Connect Gmail**: select an account, grant header-only access, read a bounded Inbox/All mail selection, then confirm or reject suggestions. App-owner Google OAuth setup is required; see [Gmail setup](docs/GMAIL_SETUP.md). No real account was accessed during implementation tests.

- Local MBOX import with progress/cancel, sender-domain suggestions grouped by signal, explicit confirmation/rejection, and import evidence attached to confirmed companies. Files are read on your device and never uploaded. See [the import guide](docs/IMPORT.md).

- Welcome → one-click demo, or searchable company selection with category filters and selected chips.
- Overview, Map, and Actions navigation; labeled bottom navigation on small screens.
- Stable SVG relationship diagram with category groups, company focus, drag-to-pan, zoom, fit, and reset; searchable accessible company/relationship list.
- Company details with Yes / No / Conditional / Unknown policy statements, applicability, review dates, limitations, and evidence panels.
- Source links and reviewed privacy-control links, with external navigation disclosed. Demo controls open local instructions.
- Task status: Not started, Opened (local instructions), Opening requested — not verified (external links), Marked done by you, undo, and reopening.
- Separate demo and personal memory, optional personal persistence, restoration, demo reset, and confirmed app-owned data clearing. Failed storage operations are visible.
- Keyboard navigation, visible focus, modal focus trapping and restoration, Escape closing, reduced-motion styles, and responsive layouts.

## Real, simulated, and unavailable

| Experience         | What it means                                                                                                                                                                                       |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Personal workspace | Manual selections, confirmed import suggestions, and local task tracking. A company is **Added by you**, not a verified account.                                                                    |
| Mail evidence      | **Found in your own export** or **Found through your Gmail connection**: a sender-domain trace, not proof of an account, a current data holding, or a transfer.                                     |
| Public catalog     | 12 recognizable services. Six selected policy facts across Gmail, Proton Mail, and Spotify were reviewed against official sources on 2026-09-07. The other nine entries say Unknown / not reviewed. |
| Demo               | 20 fictional companies, two fictional broker exposures, and AI category examples. All findings, dates, evidence, scores, and actions are labeled as examples.                                       |
| Personal scores    | **Not assessed**. A company list is not a safety rating.                                                                                                                                            |
| Holdings inference | Qualified estimates from mail patterns, with their own confidence and basis. Neither verified holdings nor published policy facts.                                                                  |
| Company breaches   | Dated public report matches or **Not found in this check**. Company history does not establish whether your information was included.                                                               |
| Personal exposure  | AI, brokers, and personal breach-address inclusion remain **Not checked**.                                                                                                                          |
| Integrations       | Direct access to other email providers, live AI/search, broker and breach APIs, automated removal, login, backend deployment, subscriptions, and notifications are unavailable.                     |

Opening an action does not finish it. Marking done does not verify deletion or change a score. Removing a company changes your workspace, not information held by that company. General policies do not establish personal data holdings or transfers.

## Storage

Self-audit answers require `importConsentVersion: 3`. A fresh second opt-in includes them; an existing version-2 opt-in requires **Allow saving self-audit answers** in Settings. Only check kind, answer enum, and report date are saved (at most three reports). Version-2 consent still covers its earlier CSV/check-history scope. No earlier consent is silently widened. Ownership, tracker matches, and holding weights are derived and never saved as personal results.

The updated second saving choice also covers password-derived domains, source/header kind, signal, row counts, read dates, rejection decisions, and check history. Earlier mail-only consent stays mail-only until **Allow saving new import sources** is explicitly accepted in Settings. The v2 key is unchanged; the expanded record carries `importConsentVersion: 2`. No password value or full URL is saved. Details below about file/Gmail imports describe the original scope.

Personal data is **session-only by default**. **Settings → Remember on this device** saves manual catalog selections and their task status. Companies selected only through import and all import details stay session-only until you also enable **Save confirmed import details on this device**. That second choice saves confirmed domains, categories, signal classes, counts, import dates, Gmail folder/limit provenance when applicable, and rejection decisions. The same separate choice covers file and Gmail suggestions, as disclosed before connection. The unconfirmed review queue and parse summary are always session-only. Subjects, raw email addresses, message bodies, and filenames are never saved. Local storage is unencrypted; demo progress is always session-only.

The key is `privacy-map:personal:v2`. Older v2 records remain readable: a missing signal union becomes the one previously retained signal, without changing dates. Discarded signals and previously merged domains cannot be reconstructed; remove affected companies, choose Suggest again for their domains, then re-import and confirm deliberately. Existing v1 records are rejected with a visible notice and are not silently migrated. Generated request statuses follow the same consent as their company; filled templates and identity data are never stored. Derived holdings and individual public breach results are not persisted. Turning Remember off removes both app-owned saved records while keeping current memory. Turning import saving off removes import details from the saved copy. **Clear all app data** clears current personal/demo state and app-owned saved data after confirmation, leaving unrelated browser storage and your export file alone.

Saved tabs adopt updates when there are no pending saved edits. Detected conflicts preserve your current session, leave the other saved copy intact, and pause saving. Settings lets you explicitly reload that copy or save your current workspace. Storage failures are visible, including inside dialogs. An older copy may survive a failed save; a best-effort per-tab marker keeps saving paused after reload. See [SECURITY.md](SECURITY.md) for exact failure and concurrency limitations.

Opening a company puts its ID in the page URL and browser history. Discovered IDs encode their domain reversibly. Clearing app data does not clear browser history. Native file import, Gmail access, and persistence are not implemented. Gmail tokens are never saved; leaving the import page clears temporary access here without revoking Google permission. Use the disconnect control or Google account permissions to revoke it.

## Commands and checks

```sh
npm run start                 # Expo development menu
npm run web                   # Local browser app
npm run typecheck             # Strict TypeScript
npm run lint                  # Expo ESLint configuration
npm test                      # Vitest domain, storage, and provider tests
npm run test:e2e              # Builds web; starts preview; tests Chrome at 3 widths
npm run build:web             # Exports to dist/; does not deploy
npm run preview               # Serves an existing dist/ at http://127.0.0.1:4173
npm run breaches:refresh      # Deliberate developer-only public snapshot refresh; needs internet
npx expo install --check      # Verify SDK-compatible dependencies
npx expo-doctor               # Official Expo checks; needs internet for metadata
npm run format               # Format source and documentation
```

Browser tests use Google Chrome installed in `/Applications` on Mac. They do not require a Playwright browser download when Chrome is already installed. If Chrome is unavailable, install it, or change the Playwright `channel` to Chromium and run `npx playwright install chromium` to use a downloaded test browser. View failures with `npx playwright show-report`. Screenshots/traces live in ignored `test-results/` and `playwright-report/` folders.

The latest local verification is recorded in [docs/QA.md](docs/QA.md). No native device, iOS Simulator, Android emulator, Safari, or Firefox result is implied by a Chrome mobile-viewport test.

The dependency audit currently has unresolved moderate advisories in Expo's transitive dependencies. See [SECURITY.md](SECURITY.md); do not run `npm audit fix --force` to downgrade the matched Expo stack.

## Project guide

```text
app/                  Expo Router routes (one routing tree)
components/           Shared UI, graph, evidence, action and modal components
lib/data/             Separate real catalog, fictional demo, and public breach snapshot
lib/domain/           Models, strict validation, scoring, graph and state rules
lib/import/           Streaming parser, candidate models and workspace validation
lib/gmail/            User-triggered Google authorization and bounded metadata reads
lib/storage/          Separate-consent local storage adapter
lib/workspace-context.tsx  Context + reducer and opt-in persistence
assets/               Local map icon (SVG source + bundled PNG)
tests/                Unit and provider/component tests
e2e/                  Browser acceptance journeys
scripts/              Local preview, icon-render helper, manual public snapshot refresh
docs/                 Scoring, source review, verification and next experiment
```

There is no backend, no Supabase package, and no empty database scaffold. Explicit datasets, the reducer, the storage adapter, and separate workspace checks form the data boundaries. `npm run icon` re-renders the bundled favicon from its local SVG using Chrome; it is not needed to start the app.

## Troubleshooting

- **Wrong Node version:** run `node --version`; with nvm, run `nvm install && nvm use` from this folder, then `npm install`.
- **npm cache permissions:** fix ownership of your user cache, or choose a user-owned cache with `npm config set cache "$HOME/.npm-cache" --location=user`. This is a per-user remedy; the repository does not override npm’s cache. Do not use `sudo npm install`.
- **Port in use:** use the alternative Expo proposes, or `npm run web -- --port 8082`. For end-to-end tests, stop another process on port 4173.
- **Stale bundle:** stop Expo and run `npm run web -- --clear`.
- **Selections disappear on reload:** that is expected in session-only mode. Enable remembering if desired.
- **Storage is blocked/corrupt:** review the visible notice; allow this site's storage and use Settings to clear the app's saved copy. Failed deletion can leave an older copy in the browser.
- **A policy has no source:** that catalog entry has not been reviewed. Unknown is intentional; it does not mean the company has no data.
- **External control asks for login:** the provider owns that page. Privacy Map never sees those credentials or verifies the resulting setting.

Read [HOLDINGS](docs/HOLDINGS.md), [BREACHES](docs/BREACHES.md), [REQUESTS](docs/REQUESTS.md), [SCORING](docs/SCORING.md), [SOURCES](docs/SOURCES.md), [SECURITY](SECURITY.md), and [NEXT_STEPS](docs/NEXT_STEPS.md) for the boundaries. Personal scores remain unassessed; the older proposed Part B score is deferred. Gmail reading requires permission and app-owner setup. Company breach comparison is local; external personal-exposure scanning is not included.

The public-record Overview now leads with dated company incidents and selected reviewed policy coverage, with **Ask companies what they hold** as its next step. Sender concentration remains supporting information in import review, not a complete authenticated inbox measure. Earlier mail classifications keep their stored signal and dates but no longer produce billing or postal-address estimates. **Re-import to refresh** uses explicit review and retains selections and task progress. No classifier score is presented as population accuracy.

## Front-page update

The personal Overview puts incident dates, reported data classes and verified/unverified labels up front, with one inclusion disclaimer per report and shared source attribution. Reports paginate to preserve a 435-word budget. Six more catalog services have narrowly sourced policy facts. The map keeps large groups in Map view, ownership moves to company details, and the full 13-check registry stays on Checks. File review can sort by envelope month; those ranges exist only in session memory and never affect inference or enter saved records. The accepted conservative classifier is unchanged. See [source review](docs/SOURCES.md) and [QA](docs/QA.md).
