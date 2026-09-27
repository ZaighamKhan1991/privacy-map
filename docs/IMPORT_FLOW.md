# Import review implementation — 2026-09-20

This change implements the supplied import-flow brief on top of the existing uncommitted 0.4.1 workspace. No commit, push or deployment is included.

## Reproduction and decisions

Before changing the screen, `tests/import-flow.test.tsx` rendered a synthetic BULK-only queue. It failed to find an enabled **Select all 1 other-email domains** control. The original screen hid the candidate, displayed **Confirm all 0 strong matches**, and instructed the user to show weak matches. The same regression passes after the change. Earlier mocked journeys all contained strong matches and did not cover this all-weak state.

The brief has conflicting requirements: weak candidates must start unticked, yet an all-weak read must immediately add every domain in one tap. The implementation follows the explicit unticked default. The user can select the weak tier once, then add once. The header truthfully says strong and medium mail matches are pre-selected; it does not claim every mail domain is selected. Saved-login candidates always start unticked.

Re-running the brief's 300-domain experiment produced one category node, **Unknown (300)**, and one ownership group, **Owner not reviewed (300)**. No auto-add behavior or new relationship kind is introduced.

Interaction counts below start after the read finishes, exclude file selection, scrolling and navigation, and count adding all three domains in each synthetic fixture:

| Fixture                         | Before                                                                                     | After                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------- |
| All Strong                      | 2: open batch preview, confirm                                                             | 1: Add selected                          |
| Mixed Strong / Medium / BULK    | 4 via the bulk workaround: show weak, set matching filter, open preview, confirm           | 2: Select other-email tier, Add selected |
| All BULK / non-English subjects | Default view has no actionable add path; 4 with the show-weak + matching-filter workaround | 2: Select other-email tier, Add selected |

The old all-BULK path was a default-screen dead end, not literally impossible: showing weak matches and entering a filter exposed a working batch action. The brief's requested “impossible to one tap” result would contradict its unticked default. For a mixed queue, adding only the default selected strong/medium set now takes one tap.

## Behavior and boundaries

- The review list is the batch preview. All strengths are available, sorted Strong / Medium / Weak in stable order and paged by 20. Selection uses local component state, resets with the pending queue, and never persists. A count states that Add includes selections outside the current filter. Select all / Clear acts on all filtered pages; the other-email shortcut acts on the entire weak tier.
- Individual Add, Reject, and Evidence remain available. Unticked candidates stay pending and are not rejected. Capacity is shown before dispatch; the existing reducer rejects invalid, duplicate, stale, and over-cap exact batches atomically.
- Removing a company with import evidence records its domain in the existing rejection ledger. Password-source provenance stays in the existing separate ledger. Persistence follows existing import-saving and expanded-source consent. Removal is blocked with a visible explanation at the rejection cap so the decision and removal remain atomic.
- Web map and welcome lead with mail import. The reviewed picker remains available and explains why personal mail providers cannot appear through import. Native branches keep the picker as the usable primary action and explain that mail import requires web; native rendering is not verified.
- Overview counts companies suggesting postal addresses, billing, account details and email-only holdings using existing inference output. Categories can overlap; email-only excludes records with any additional holding. Zero and singular/plural counts, captions, per-row confidence, and separate policy meaning remain explicit.
- FILE_IMPORT / GMAIL_READ / PASSWORD_MANAGER still record only completed reads. Adding a batch, removing or rejecting does not run or refresh a check.

Compared with the captured starting workspace, `lib/domain/graph.ts` (including `addedEvidence`, `companyRelationships`, `validateRelationship`), `lib/domain/models.ts` (relationship schema), `lib/import/models.ts`, `lib/import/workspace.ts` (personal schema), `lib/storage/adapter.ts` (saved schema/builder/key/versions), `lib/domain/holdings.ts` and `lib/workspace-context.tsx` are byte-for-byte unchanged. The IMPORT_CONFIRM_BATCH reducer branch is unchanged. Existing user diffs in those files are preserved. New invariant tests exercise both independent addedEvidence call sites: graph relationships and the rendered company route. Pending/removed candidates emit no added evidence; only affirmed import IDs can reach those surfaces through validated state.

## Verification

The live Expo compatibility checks required patch updates of expo, expo-constants and expo-router within SDK 57, installed with `npx expo install` and reflected in package-lock.json. No new runtime dependency was added.

Final results and screenshot review are recorded in [QA.md](QA.md). Synthetic mail/CSV and mocked Gmail only; no real mailbox or credential export was opened. Personal scoring, demo results, inference rules, and storage consent remain unchanged.
