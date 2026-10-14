# Mail-derived holdings · v0.4.1

The Sprint 1/2 update adds one separately sourced rule: `CREDENTIAL_SAVED` → `ACCOUNT` / `LIKELY`, with basis **A saved login for this site exists in the file you provided.** A saved-login file alone does not imply an email-address holding. Its source observation and table caption explain stale/shared credentials and unverified current ownership. Pure mail retains the rules and caption below; mixed map sources use a records-specific caption. Source provenance remains distinct from published policy. See [PASSWORD_IMPORT](PASSWORD_IMPORT.md).

Privacy Map estimates what a sender **likely holds** or **may hold** from classified mail patterns. It has not inspected that company's database. An inference is a sixth, separate meaning alongside user selection, published policy, mail observation, fiction, and a check that never ran. It is neither a `PolicyFact` nor an `ExposureFinding`.

## Rules

`lib/domain/holdings.ts` exports the pure `inferHoldings(signals)` function. Every output has a holding, its own `LIKELY` or `POSSIBLE` confidence, and a basis. These confidence words are qualitative rules, not calibrated probabilities and not the confidence attached to source evidence.

| Mail signal             | Inferred holding | Confidence | Exact basis                                                          |
| ----------------------- | ---------------- | ---------- | -------------------------------------------------------------------- |
| Any nonempty signal set | EMAIL            | LIKELY     | They sent mail to your address.                                      |
| ACCOUNT_RECOVERY        | ACCOUNT          | LIKELY     | A password-reset or verification message was sent to you.            |
| POLICY_NOTICE           | ACCOUNT          | POSSIBLE   | Companies usually email policy changes to registered users.          |
| SIGNUP                  | ACCOUNT          | POSSIBLE   | A welcome or signup message was sent; signup may not have completed. |
| TRANSACTION             | BILLING          | LIKELY     | A receipt, invoice or order confirmation was sent to you.            |
| SHIPPING                | POSTAL_ADDRESS   | LIKELY     | A shipping or delivery message was sent to you.                      |

An empty set produces no inference. BULK produces EMAIL only. A generic receipt never produces a postal-address inference: it may concern digital goods. Postal-address and billing inferences now require phrase-shaped subject evidence: for example, `your package is on its way` or `here is your receipt`, with closed remainder and sibling checks plus a global list-mail gate. Bare `on its way`, `invoice` and `receipt` no longer suffice. Prefer BULK over a false strong signal; promotional templates or sales must not mint postal-address or billing claims. Signal enums, priority, and this holdings mapping remain unchanged. See [IMPORT](IMPORT.md) for the exact scope; there is no exception to the list-mail gate.

Duplicate holdings collapse to one result, retaining the higher confidence. Ties choose the first signal in the fixed signal priority. Results follow the holding-enum order, making combinations deterministic. These are restrained heuristics: a receipt need not imply stored payment-card details, and shipping may concern a gift or third-party recipient. None of the output reveals an actual email address, payment detail, or postal address.

## Presentation

An inference must never be readable as a verified fact. Since v0.4.1, this is expressed by **one persistent caption per inference table**, a visible **Confidence** value on every row, **likely holds / may hold** wording on every row, and a mail-pattern basis in the Why column. This deliberately replaces v0.4's repeated per-block disclaimer; it does not weaken the distinction between inference, observation, and policy. The caption is:

> Inference from your mail — not company statements, and not verified.

The caption is a real visible HTML `caption`, the table's accessible name, placed above the rows with no interaction needed. The brief's below-table company example is resolved in favor of its governing rule that the caption must not be below the table's fold. Desktop tables use three columns; below 720px they use two, with visible confidence words in the first cell. No confidence is hidden or conveyed by color alone.

The outlined confidence badges use existing amber tokens and remain distinct from policy badges. Tables use `th scope="col"` headers and `th scope="row"` first cells. Candidate/company cards preserve the observation line: sender domain, file/Gmail source, read/import date, and patterns. They sit after mail evidence and outside the policy section. The forwarded/spoofed/shared-account/older-mail limitation appears once beneath each company table. Native has a simple flex fallback and remains unverified.

The personal Overview now leads with public company breach incidents and selected reviewed policy coverage. Input-derived concentration and inferred-holding totals were removed from that headline: they mostly repeated the supplied file and required disproportionate caveats. Inferences remain supporting detail in import review, company tables and the map, with their full confidence and basis. The Overview never calls a contact trace an account or an incident a personal compromise. Request completion is labelled Done by you; a personal score remains null.

Personal maps group above ten nodes by the strongest applicable holding group: postal address, billing, account, email clue only, or no mail evidence. One company appears in one group, even if it has several inferences. Group labels remain qualified; they do not say a company "has" the user's data. Open a group or company to see the confidence, basis, and disclaimer. Expanded groups page ten company nodes at a time without leaving Map view. Ownership is available on company pages, not as a top-level grouping. The accessible company list uses one shared line-weight/inference caption, with short counts on each row. Category grouping remains an optional view; demo grouping and scores are unchanged.

## Signal storage and compatibility

Both parsers retain the sorted, unique **union of per-message classifications** within one read, while keeping `signal` as the strongest class for existing ordering. A message itself still receives one highest-priority class. Priority is ACCOUNT_RECOVERY, POLICY_NOTICE, SHIPPING, TRANSACTION, SIGNUP, BULK. Raw subjects are discarded, not saved alongside the union.

Strict candidate validation rejects duplicate/unsorted unions or a union whose first element differs from `signal`. Older v2 records without `signals` normalize to `[signal]` without changing dates, counts, or provenance. Previously discarded weaker signals cannot be reconstructed. Re-import does not silently overwrite an already confirmed record. Version-1 mail records may appear for explicit refresh confirmation on the next read; the original signal is retained until confirmed, but SHIPPING/TRANSACTION are excluded from all holdings calculations in the meantime. Current-version confirmations remain excluded. This only changes eligibility for the next read; it does not add the company automatically. Existing v1 records still require the documented fresh-start path.

The union is saved only with the separate import-details opt-in. Derived holdings themselves are recomputed locally and never persisted. An older app can reject new v0.4 records rather than incorrectly interpret them; use the current app to reopen them.

Unit tests cover every signal, every pair, confidence upgrades, determinism, legacy normalization, shipping phrases, and transaction/postal restraint. Component tests require one visible named caption per table, confidence and qualified wording per row, row/column headers, unchanged full company bases. Browser tests assert two columns at 320/390px, three at 1440px, no page overflow, wrapped domains, one main heading, controls at least 44×44, and structural separation from policy. Tests also cover the 719/720px boundary. See [QA](QA.md) for measured contrast, before/after word counts, screenshots, and executed checks.

`lib/import/inference.ts` applies this version projection at presentation boundaries, including map grouping/line weights. It never mutates the stored union or `inferHoldings`. Every affected inference table displays the earlier-reader caption and a company card offers **Re-import to refresh**. The public-record Overview no longer aggregates holdings.
