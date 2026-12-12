# Documentation and CI verification — December 12, 2026

Based on public main commit `853f72944d43493d5c509bfb28bdf22af3360d49` in an isolated checkout. Existing edits in the owner's working directory were not copied or changed. No classifier or application behavior was changed.

- Type checks: pass (application, browser tests and unit-test configurations).
- ESLint: pass.
- Vitest: 276 tests across 27 files pass.
- Web export: pass.
- Installed-SDK dependency-map comparison: pass in offline mode; does not check latest patch freshness.
- Expo Doctor online: 20/21 pass. The version check recommends newer patch releases for Expo, expo-constants, expo-linking and expo-router. The existing lockfile is retained; this documentation/CI change does not perform a runtime upgrade. Dependency advisories remain documented in SECURITY.md.
- Provenance: the historical combined commit is explicitly acknowledged in PROVENANCE.md. The script warns about it and rejects additional combined commits. No historic independence claim is made.

The new CI workflow runs type checks, lint, unit tests, web build and browser journeys against the locked installation. It does not claim latest-package freshness, deploy the app or refresh datasets. npm installation in the review environment hit cache permissions and a registry timeout, so local validation used a copied existing dependency installation matching the unchanged lockfile. The first hosted Linux run independently passed `npm ci`, type checks and lint. It found an existing Mac-only `/private/tmp` path in the front-page test's rendered-fixture output. The test now uses Node's platform temporary directory; all 11 front-page tests passed locally with an explicitly selected temporary directory and the output file was verified there. Test assertions and application behavior are unchanged.

The December 12 full dependency audit reports 31 entries (18 moderate, 11 high, 2 critical); see SECURITY.md. Functional CI is separate from dependency-security remediation.

All 162 Chrome browser cases passed across desktop, mobile and narrow viewports (54 each). The demo image comes from the existing desktop demo journey and contains fictional data. A separate temporary-repository negative check confirmed that a new combined classifier/held-out commit is rejected. Documentation links were checked locally. Tests do not access a real mailbox. Hosted Linux/Chromium workflow status must be checked on GitHub independently of these local results.
