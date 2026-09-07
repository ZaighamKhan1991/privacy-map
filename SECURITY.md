# Privacy Map v0.1 data handling

## What this app actually does

This is a local-first manual company workspace plus a fictional demonstration. It does not request identity details, login credentials, inbox access, or API keys. There are no analytics, advertising, session replay, notification, scanning, AI, broker, breach, or removal providers. Application assets and policy summaries are bundled.

The app makes no background third-party requests. Explicitly opening an official source or privacy control leaves the app and is subject to that provider's policies. The complete selected-company list is never sent to a provider. Internal company pages include the individual company ID in their URL, as disclosed below. Web links use HTTPS, `noopener`, `noreferrer`, and a no-referrer policy. Source HTML is never executed or inserted as markup. Demo source addresses do not trigger external requests.

Expo's development server serves local assets and supports local development connections. The npm scripts disable Expo telemetry and use offline mode for running/building the app; package installation and optional compatibility/audit tools still need a network connection. This development tooling is distinct from app runtime behavior.

## Memory and persistence

- Personal selections and action status live in memory by default. Reloading discards session-only changes.
- “Remember on this device” is opt-in and stores only version metadata, consent, company IDs, and action statuses under `privacy-map:personal:v1` in this origin's local storage.
- Ordinary local storage is not encrypted secret storage. Other scripts running on the same origin, browser extensions with permission, or someone using that browser profile may access it. Do not store secrets or sensitive identity data here.
- Demo data is bundled and demo progress is session-only. It is never serialized into the personal record.
- Runtime validation rejects corrupt, obsolete, mixed-mode, duplicate, and unknown records. A failed read starts a fresh session with a visible notice. A failed write disables saving without deleting the previous valid copy. The notice explains that current changes are lost on reload and any older saved copy will be restored. A boolean `privacy-map:save-failed:v1` marker in session storage persists in that tab until an explicit successful retry or saved-copy removal. It contains no company IDs or progress. On reload it surfaces the stale-copy notice and keeps Remember off. If session storage is also blocked, this breadcrumb is unavailable; an older saved record can restore saving on reload.
- Turning persistence off removes the saved copy and retains current session memory. Clear all app data clears personal memory, saved personal data, and current demo progress. Only the app’s personal storage key and this tab’s save-failure marker are removed, never all browser storage. Failure to remove the saved copy is reported with recovery instructions.
- Saved tabs adopt updates without changing workspace mode; adoption is not echoed back as another write. Removal revokes writes in the other tabs, including a check before pending writes. Their in-memory sessions remain; clear or close each tab to discard those. Snapshot updates use last-write-wins behavior, not conflict merging. A tab with Remember off is not silently opted back in by another tab.
- Opening `/company/<id>` records that company ID in the page URL and potentially browser history, even in session-only mode. Clear all app data cannot remove browser history. Browser-level history/site-data controls are separate.
- Native currently uses memory only. The opt-in control explains that persistence is implemented for web.

External-link progress records an opening request, not successful navigation; browsers may block it. Existing external OPENED statuses are displayed with the same unverified wording. Local instructions can be marked Opened. The app stores self-reported task completion, not proof of deletion. Removing a service from the workspace only removes its selection and task progress. It makes no request to that company.

## Dependency audit at development time

`npm audit --omit=dev` on 2026-09-07 reported **13 moderate entries**, tracing to two underlying advisories:

- [decode-uri-component malformed-input denial of service](https://github.com/advisories/GHSA-vcc3-ghjq-m6fr), through Expo Router's `query-string` dependency. The available fixed decoder is ESM while the currently required decoder API is CommonJS. A forced version override was not applied without compatibility evidence.
- [uuid buffer-bound validation](https://github.com/advisories/GHSA-w5hq-g745-h8pq), through `xcode` and Expo's native configuration/build tools. v0.1 does not run a native build or use this API in its app code, but the dependency remains installed.

No high or critical entries were reported in that audit. Automated suggested fixes would downgrade Expo/Router to incompatible major versions; they were not applied. This is an unresolved dependency limitation, not a clean audit. Recheck upstream patches before any public deployment or native release.

## Before sensitive data or an inbox integration

Create a server-side credential/token boundary, documented consent and revocation, minimal provider scopes, bounded retention, deletion and recovery mechanisms, identity/source validation, redacted logs, and access controls. Review dependency advisories and deployment security headers for the actual host. Test privacy failures as carefully as successful flows. Do not put server secrets in frontend code or `EXPO_PUBLIC` variables.

No compliance status, certification, security guarantee, or production-scanner readiness is claimed. Report issues through the repository's maintainers using a private channel when available; do not put secrets or personal data in public issues.
