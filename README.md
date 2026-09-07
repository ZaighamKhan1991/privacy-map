# Privacy Map · v0.1

A small, usable Expo Web app for understanding a manually added company list, reading sourced policy statements, and tracking privacy steps. Includes a clearly labeled fictional demo. It is **not a production privacy scanner**.

## Run on your Mac

Use Node **22.14.0 or newer in the 22.x line**, or Node 24+. This project was developed with Node 22.14.0 and npm 10.9.2. `.nvmrc` is provided if you use nvm.

From the existing repository folder in Terminal:

```sh
npm install
npm run web
```

Expo prints a localhost URL, normally [http://localhost:8081](http://localhost:8081), and opens your browser. If it does not open automatically, copy the printed address into your browser. Press **Control+C** in Terminal to stop the server.

All project files are directly in this repository. Do not create another `privacy-map` folder inside it. No environment file, account, API key, Docker, Xcode, or Supabase is needed. Package installation needs internet; the running app uses bundled data and assets.

## What works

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
| Personal workspace | Real manual selection and local task tracking. A company is **Added by you**, not a verified account.                                                                                               |
| Public catalog     | 12 recognizable services. Six selected policy facts across Gmail, Proton Mail, and Spotify were reviewed against official sources on 2026-09-07. The other nine entries say Unknown / not reviewed. |
| Demo               | 20 fictional companies, two fictional broker exposures, and AI category examples. All findings, dates, evidence, scores, and actions are labeled as examples.                                       |
| Personal scores    | **Not assessed**. A company list is not a safety rating.                                                                                                                                            |
| Exposure scanning  | AI, brokers, and breaches are **Not checked**. No scans are performed.                                                                                                                              |
| Integrations       | Inbox access, live AI/search, broker and breach APIs, automated removal, login, backend deployment, subscriptions, and notifications are unavailable.                                               |

Opening an action does not finish it. Marking done does not verify deletion or change a score. Removing a company changes your workspace, not information held by that company. General policies do not establish personal data holdings or transfers.

## Storage

Personal data is **session-only by default**. Reloading starts fresh unless you enable **Settings → Remember on this device**. Opt-in stores only personal company IDs, task statuses, and version/consent metadata in this browser's local storage. Local storage is not encrypted secret storage. Demo progress is always session-only.

Turning remembering off deletes the saved copy while keeping current memory. **Clear all app data** removes the app's stored personal record and in-memory personal/demo progress after confirmation; it leaves unrelated browser storage alone. Saved tabs synchronize personal selections and progress. Removing the saved copy turns Remember off in other open tabs; their session memory remains. Simultaneous edits use the latest saved snapshot, without merging. Saving can fail in restricted browsers: unsaved changes are lost on reload and any older saved copy is restored. A best-effort per-tab failure marker keeps saving paused after reload until you explicitly retry. Settings also offers Remove saved copy. Native persistence is not implemented.

Opening a company puts its ID in the page URL and browser history. Clear all app data does not clear browser history.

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
lib/data/             Separate real catalog and fictional demo fixtures
lib/domain/           Models, strict validation, scoring, graph and state rules
lib/storage/          Small local storage adapter
lib/workspace-context.tsx  Context + reducer and opt-in persistence
assets/               Local map icon (SVG source + bundled PNG)
tests/                Unit and provider/component tests
e2e/                  Browser acceptance journeys
scripts/              Local preview and icon-render helper
docs/                 Scoring, source review, verification and next experiment
```

There is no backend, no Supabase package, and no empty database scaffold. Integration boundaries are the explicit datasets, reducer, adapter, and NOT_RUN assessments. `npm run icon` re-renders the bundled favicon from its local SVG using Chrome; it is not needed to start the app.

## Troubleshooting

- **Wrong Node version:** run `node --version`; with nvm, run `nvm install && nvm use` from this folder, then `npm install`.
- **npm cache permissions:** fix ownership of your user cache, or choose a user-owned cache with `npm config set cache "$HOME/.npm-cache" --location=user`. This is a per-user remedy; the repository does not override npm’s cache. Do not use `sudo npm install`.
- **Port in use:** use the alternative Expo proposes, or `npm run web -- --port 8082`. For end-to-end tests, stop another process on port 4173.
- **Stale bundle:** stop Expo and run `npm run web -- --clear`.
- **Selections disappear on reload:** that is expected in session-only mode. Enable remembering if desired.
- **Storage is blocked/corrupt:** review the visible notice; allow this site's storage and use Settings to clear the app's saved copy. Failed deletion can leave an older copy in the browser.
- **A policy has no source:** that catalog entry has not been reviewed. Unknown is intentional; it does not mean the company has no data.
- **External control asks for login:** the provider owns that page. Privacy Map never sees those credentials or verifies the resulting setting.

Read [SCORING](docs/SCORING.md), [SOURCES](docs/SOURCES.md), [SECURITY](SECURITY.md), and [NEXT_STEPS](docs/NEXT_STEPS.md) for the boundaries. The next recommended engineering experiment is a private, explicitly consented Gmail sender-metadata review with a server-side credential boundary; no such integration is included or authorized by running this app.
