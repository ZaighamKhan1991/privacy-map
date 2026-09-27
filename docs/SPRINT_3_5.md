# Sprints 3–5 implementation record

Repository root confirmed on 2026-09-13. Work builds on the uncommitted Sprint 1/2 implementation: 173 unit tests and 114 browser tests, rather than the new brief's stale 66-browser-test count. No prior changes are discarded.

## Decisions before implementation

- Graph Option A: preserve deterministic positions, the 24px minimum visible edge, and row-scaled height. Encode the amount inferred with stroke width only; keep node geometry and provenance styles intact. Weight is derived from distinct holdings (Likely contributes 2, Possible 1), never from ownership, trackers, self-reports, or task status. It is not certainty or a score.
- Ownership requires separate reviewed support for an existing catalog parent. An existing parent string alone is not evidence. Unreviewed and discovered domains stay Owner not reviewed. Ownership uses a separate structure view, never a subject-to-owner data edge.
- Self-audit reports are strictly enumerated answers with dates, derived USER_REPORTED / USER_SPECIFIC evidence, and no free-text entry. They never become app-performed RUN records. New storage scope requires a renewed explicit second opt-in; previous consent stays narrower.
- Tracker Radar is licensed CC BY-NC-SA 4.0, not a permissive commercial licence. Its separately attributed, trimmed snapshot retains exact example-site request observations and dataset-reported tracker owners. Missing sample matches are inconclusive. It is never fetched at runtime and never describes the user's browsing or account disclosures.

## Outstanding inputs

The actual Gmail 403 reason and real Takeout layout remain unavailable. The new brief explicitly carries those stop conditions forward; neither reader is changed by assumption. Sprint 5 depends on Takeout, so its additional response readers and recipient edges are not started.

The referenced PRIVACY_MAP_V02_BUILD_BRIEF.md is no longer at its previously supplied Downloads path. Searches of Downloads, Documents, Desktop, and attachment text found no copy. Its §§5–6 were requested to verify the exact personal-score weights, coverage threshold, and input rules. No missing score specification is invented.

## Implemented

- Sprint 3: three source-reviewed catalog ownership bindings and unknowns, map grouping/company sources; three structured guided self-audit steps with independent USER_REPORTED evidence and version-3 saving consent; deterministic Option A line-width encoding with text counts and unchanged provenance/geometry.
- Sprint 4 tracker item: manually refreshed, runtime-validated, separately licensed eight-tracker US snapshot with 32,537 exact example-site pairs. Company details exposes a separate public request/owner graph. No live scan, inferred personal disclosure, score input, or broad ownership lookup.
- Rolling defects: surviving summary plurals, Gmail keyboard focus after removed controls, initially empty live-region containers, named filter groups, and split browser/tooling TypeScript scopes with a Node-global lint guard.
- Documentation: [SELF_AUDIT](SELF_AUDIT.md), [OWNERSHIP_GRAPH](OWNERSHIP_GRAPH.md), [TRACKERS](TRACKERS.md), expanded SECURITY/README/checks/scoring/next-steps notes, and a current critical-review handoff.

## Verification

183 unit tests in 17 files and 126 Chrome browser cases passed. Typecheck, lint, web export, formatting, diff whitespace and Expo compatibility passed; Expo Doctor passed 21/21. Production audit remains 13 moderate entries, no high/critical, unchanged dependencies. Screenshots were captured and reviewed at 1440, 390 and 320 px. See [QA](QA.md) for commands, synthetic/public data distinctions, initial development failures and limitations. No new runtime dependency or package-lock changes. All changes remain uncommitted and unpushed in the existing root.

This is intentionally a **partial delivery of Sprints 3–5**, not a completed personal score or response-reading roadmap. The three missing inputs above remain necessary.
