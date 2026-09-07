# v0.1 verification

Environment: macOS, Node 22.14.0, npm 10.9.2, Expo 57.0.20, Chrome. Review date: 2026-09-07.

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

Native iOS/Android rendering, touch gestures on real devices, native storage, VoiceOver/TalkBack, Safari, Firefox, and actual signed-in provider controls. Chrome viewport emulation is not a native-device test. There is no deployment or real exposure scanner to test. Future sensitive-data processing requires the separate work described in `NEXT_STEPS.md`.
