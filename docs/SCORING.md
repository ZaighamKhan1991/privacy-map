# Illustrative scoring: sample-1.0

These calculations demonstrate a report interface. They are not scientifically validated privacy ratings or measures of safety. Higher means **less observed exposure in the fictional checks included here**. They say nothing about real people or companies.

Implementation: `lib/domain/scoring.ts`. Fixtures: `lib/data/demo.ts`.

## Current scoring blocker (2026-09-13)

The Sprints 3–5 brief now authorizes the personal floor model from v0.2 Part B, §§5–6. That source file is missing from its supplied path and was not found in local document/attachment searches; the exact sections have been requested. The new brief gives seven invariants but not the original input/weight/coverage-threshold specification. No personal number or substitute algorithm is shipped until those sections are available. This is an outstanding requirement, not completed Sprint 4.

The registry’s N-of-13 app-performed check coverage is distinct from any score denominator. Self-audit reports are separate USER_REPORTED evidence, never app checks or scoring inputs. Ownership, public crawl requests, policy facts and user task completion are not scoring inputs. Personal scores currently remain null; demo sample-1.0 remains 48 (6/8) and 78 (4/5).

## v0.2 scope

The current v0.4 build adds mail-derived holdings estimates, bundled company breach history, and generated request templates. Personal scores remain null after confirmations, company report matches, and task completion. These are not identity-matched personal exposures and never enter the fictional sample score. The older proposed personal-1.0 / Part B model remains deferred; no implementation or validation of it is claimed.

## Eligibility and duplicates

A deduction requires a demo finding with a supported claim, matched scenario identity, a dated FOUND assessment, and referenced USER_SPECIFIC demo evidence. General policies are not eligible. Identity mismatches, unsupported assertions, ERROR, INCONCLUSIVE, and NOT_RUN checks cannot support deductions.

Findings are deduplicated by information category plus normalized fact key, regardless of which sample system repeated the fact. AI deductions are additionally capped at one deduction per information category. Repeated employer results from Sample AI systems A and B have distinct assessment and evidence records, appear in separate cards, and count once. Coverage counts five AI categories, not the six assessment cards.

## AI Privacy example

Start at 100 and subtract these weights for eligible categories:

| Information | Deduction | Fixture outcome                           |
| ----------- | --------: | ----------------------------------------- |
| Employer    |         6 | Found in sample                           |
| City        |         4 | Found in sample                           |
| Education   |         5 | Inconclusive identity match; not deducted |
| Email       |        12 | Found in sample                           |
| Phone       |        23 | Not found in this limited sample check    |

Fixture score: `100 - 6 - 4 - 12 = 78`. Four of five planned AI categories are conclusive. The weights are arbitrary demonstration choices; they total 50, so the AI demonstration's maximum deduction is 50. The remaining numerical headroom has no calibrated meaning. A fact being discoverable through AI-assisted search does not establish use in model training.

## Overall privacy example

`score = clamp(100 - AI deduction - broker deduction - breach deduction, 0, 100)`

| Component          | Formula                                   | Maximum deduction |
| ------------------ | ----------------------------------------- | ----------------: |
| AI discoverability | Sum of eligible AI category weights above |                50 |
| Broker listings    | 15 × distinct eligible sample listing     |                30 |
| Breaches           | 10 × distinct eligible sample event       |                20 |

Fixture score: `100 - 22 - 30 - 0 = 48`. Six of eight planned checks are conclusive: four AI categories and two fictional broker directories. Education is inconclusive; breaches have not been checked. No breach deduction does **not** mean no breaches.

## Missing data and limitations

Coverage is returned separately from the score. The planned slots are five AI categories, one per fictional broker company, and a breach check. Missing assessments remain in that denominator; failures and inconclusive checks do not count as completed. Contradictory or unresolved outcomes in a slot keep it incomplete.

When there are no eligible deductions and any planned check is missing or unresolved, the result is null, not 100. An illustrative 100 can only be returned for a fully conclusive sample with no eligible findings, still labeled as a limited, fictional check. When deductions exist with partial coverage, the sample score can be displayed alongside the gaps; it does not claim completeness. Missing weights are never redistributed.

Personal mode always returns a null score and “Not assessed,” even if a caller accidentally supplies demo fixtures. A list of services does not measure exposure. Actions and company selections are not inputs to the score. Marking a task done, resetting task progress, or removing a company does not resolve evidence or improve a score.
