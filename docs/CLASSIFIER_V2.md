# Classifier v2: independent validation and limitations

## Accepted conservative rewrite

The owner explicitly chose to keep the conservative rewrite after reviewing the blind recall regression and incomplete independent per-row coverage. The anchored grammar remains in the implementation with those limitations documented. No held-out subject or pattern was widened after seeing the misses. This decision does not establish population accuracy or satisfy the missing coverage requirement. Nothing is committed or deployed.

## What was measured

The 2026-09-20 precision fix resolved its seven reported marketing subjects; this is a second iteration, not a claim that the earlier work was worthless. Its authored fixtures mainly measured known branches. The new blind set was authored in a separate fresh agent session using only HOLDINGS class definitions and presentation copy, without classifier/table/fixture access. It contains 56 positives and 26 negatives, all invented. Per-entry hashes and introduction measurements are in tests/fixtures/heldout.lock.json.

The brief reports **69% (29/42)** out-of-sample recall and 86% after adding rows on its own roughly 150-subject corpus. That corpus was not supplied, so neither figure was reproduced. **69% is a reported external corpus result, not a measured floor for this implementation.** On the new blind set, recognition declined from **9/56 (16.1%) to 3/56 (5.4%)**, while false positives on negative subjects fell from **2/26 to 0/26**. No mailbox/population inference is justified.

## Per-signal precision and recall

Precision is correct predictions / all predictions of that class; recall is correct predictions / labelled instances. BULK precision counts missed events as false positives for BULK. A dash means there were no predictions, not perfect precision.

### Blind held-out

| Signal           |           Before P | Before R |            After P | After R | After TP / FP / FN |
| ---------------- | -----------------: | -------: | -----------------: | ------: | -----------------: |
| ACCOUNT_RECOVERY |              80.0% |    33.3% | — (no predictions) |    0.0% |         0 / 0 / 12 |
| POLICY_NOTICE    | — (no predictions) |     0.0% | — (no predictions) |    0.0% |         0 / 0 / 10 |
| SHIPPING         | — (no predictions) |     0.0% | — (no predictions) |    0.0% |         0 / 0 / 12 |
| TRANSACTION      |              80.0% |    33.3% |             100.0% |    8.3% |         1 / 0 / 11 |
| SIGNUP           |             100.0% |    10.0% |             100.0% |   20.0% |          2 / 0 / 8 |
| BULK             |              33.8% |    92.3% |              32.9% |  100.0% |        26 / 53 / 0 |

### Historical authored (including FN105 relabel)

| Signal           | Before P | Before R | After P | After R | After TP / FP / FN |
| ---------------- | -------: | -------: | ------: | ------: | -----------------: |
| ACCOUNT_RECOVERY |   100.0% |   100.0% |  100.0% |   83.3% |          5 / 0 / 1 |
| POLICY_NOTICE    |   100.0% |   100.0% |  100.0% |  100.0% |          5 / 0 / 0 |
| SHIPPING         |   100.0% |   100.0% |  100.0% |  100.0% |         10 / 0 / 0 |
| TRANSACTION      |    92.9% |   100.0% |  100.0% |  100.0% |         13 / 0 / 0 |
| SIGNUP           |   100.0% |   100.0% |  100.0% |  100.0% |          3 / 0 / 0 |
| BULK             |   100.0% |    97.2% |   97.3% |  100.0% |         36 / 1 / 0 |

## Safety gates and their scope

- Negative tier histogram: **23 tier 0 / 21 tier 1 / 87 tier 2**; **80 tier-2 negatives** have neither PROMO nor list-mail markers. This includes historical/ledger negatives and the generated event-plus-prose family, not blind negatives alone.
- Separator/prose, colon-apposition, prefix and one-directional promotional/brand sibling matrix: **19,314 cases, zero failures**. In-clause remainder family: **1,665 cases, zero failures**. Every rejection is checked through inferHoldings for EMAIL/LIKELY only.
- The grammar supplied in the brief admitted “Rethinking FableNest: password reset instructions” as a capitalized brand prefix. A generated-prefix test exposed this before blind measurement; Rethinking was added to the closed prefix stop set. No held-out tuning followed.
- Single-clause positives are the input to the remainder and colon/dash families. Appending prose to an existing promotional suffix does not put that prose inside the event clause; asserting otherwise conflicts with the brief's permitted promotional siblings. Colon/dash equivalence is asserted for non-event prose, not identifiers or brands, because those boundaries deliberately have different semantics.
- All 27 event rows have three authored surface variants and sole-cause checks; authored cases have novel brand/content tokens and an explicit shape inventory. Historical 73 fixtures are retained as history, including their token-novelty weaknesses. These are branch checks, not independent recall evidence. **The requested blind sole-cause positive for every row is not met.** It cannot be manufactured by changing a frozen blind corpus to fit the table.
- 20,000 classifications: **38.7 ms** in the captured run; 16 KiB digit-run subject: **0.0145 ms median** (10 calls, below the 1 ms gate). Wall-clock numbers vary by host.
- Evaluation order/repetition do not change results. The closed remainder lint forbids open [a-z]+/[a-z]\* runs; ID length, subject cap and finite time tokens bound parsing.

## Provenance enforcement

Authored subjects can inform design; heldout.ts is frozen independently; regression.ts is an append-only A–E ledger. SHA-256 checks protect both ledgers. scripts/check-classifier-provenance.mjs intersects full git histories for heldout.ts and subject-signal.ts; CI checks out complete history. A future commit touching both fails. Because this task makes no commits, the initial corpus and classifier must be committed separately if the owner later authorizes commits. The working tree itself is not a substitute for that history check.

None of this makes tuning impossible, only loud. Easy blind subjects can still be authored; tier constraints and generated families reduce that risk without eliminating it. A stricter gate is not proof of population accuracy.

## Explicit behavior decisions in the implementation brief

The user's instruction to implement the brief covers its specified behavior changes: FN105 (“Receipt for order FN105 | newsletter and offers”) changes TRANSACTION → BULK via the unconditional list-mail gate; “Here is your receipt” remains TRANSACTION via T9. Both are regression-tested and AGENTS.md is updated. The newly measured blind recall regression was raised separately, and the owner subsequently instructed: “keep the conservative rewrite.” The frozen corpus and measured misses remain unchanged.

## Held-out misses (unchanged)

These are invented test messages, not personal mail. Diagnostic traces remain test-only; production callers receive a signal, and real subjects/traces must never be rendered, persisted or logged.

| ID             | Synthetic subject                                                 | Expected         | Trace rule / pattern | Rejected remainder                      |
| -------------- | ----------------------------------------------------------------- | ---------------- | -------------------- | --------------------------------------- |
| recovery-01    | Your Bramblepath password has been reset                          | ACCOUNT_RECOVERY | no-anchor / —        | —                                       |
| recovery-02    | Verify your email address for Wrenbasket                          | ACCOUNT_RECOVERY | remainder / R3       | for Wrenbasket                          |
| recovery-03    | Use 483921 to reset your Juniper Quill password                   | ACCOUNT_RECOVERY | no-anchor / —        | —                                       |
| recovery-04    | Confirm this email to finish verifying your Tallow Grove account  | ACCOUNT_RECOVERY | no-anchor / —        | —                                       |
| recovery-05    | A password reset was requested for your Copper Finch account      | ACCOUNT_RECOVERY | no-anchor / —        | —                                       |
| recovery-06    | Your Moss Harbor email verification link                          | ACCOUNT_RECOVERY | no-anchor / —        | —                                       |
| recovery-07    | Here is the link you requested to reset your Fernfolio password   | ACCOUNT_RECOVERY | no-anchor / —        | —                                       |
| recovery-08    | Lark Assembly: please verify that this is your email              | ACCOUNT_RECOVERY | no-anchor / —        | —                                       |
| recovery-09    | Reset your password for Pebble Lantern                            | ACCOUNT_RECOVERY | remainder / R2       | for Pebble Lantern                      |
| recovery-10    | Verification code 760114 for your Willow Atlas account            | ACCOUNT_RECOVERY | remainder / R5       | 760114 for your Willow Atlas account    |
| recovery-11    | Finish verifying your email at Clover Circuit                     | ACCOUNT_RECOVERY | no-anchor / —        | —                                       |
| recovery-12    | Your password reset link expires in 20 minutes - Dapple Desk      | ACCOUNT_RECOVERY | remainder / R1       | expires in 20 minutes                   |
| policy-01      | We have updated the Bramblepath privacy policy                    | POLICY_NOTICE    | no-anchor / —        | —                                       |
| policy-02      | Changes to the Wrenbasket Terms of Service take effect October 12 | POLICY_NOTICE    | no-anchor / —        | —                                       |
| policy-03      | Juniper Quill: an update to our privacy notice                    | POLICY_NOTICE    | no-anchor / —        | —                                       |
| policy-04      | Our revised terms apply to your Tallow Grove account next month   | POLICY_NOTICE    | no-anchor / —        | —                                       |
| policy-05      | Copper Finch is changing its data retention policy                | POLICY_NOTICE    | no-anchor / —        | —                                       |
| policy-06      | Notice of changes to the Moss Harbor user agreement               | POLICY_NOTICE    | no-anchor / —        | —                                       |
| policy-07      | Please review the updated Fernfolio privacy statement             | POLICY_NOTICE    | no-anchor / —        | —                                       |
| policy-08      | Lark Assembly terms and privacy policy have changed               | POLICY_NOTICE    | no-anchor / —        | —                                       |
| policy-09      | We are updating how Pebble Lantern describes its use of cookies   | POLICY_NOTICE    | no-anchor / —        | —                                       |
| policy-10      | Willow Atlas: revised service terms effective November 1          | POLICY_NOTICE    | no-anchor / —        | —                                       |
| signup-01      | Welcome to Bramblepath, your account is ready                     | SIGNUP           | remainder / G1       | Bramblepath, your account is ready      |
| signup-03      | You are all set to get started with Juniper Quill                 | SIGNUP           | no-anchor / —        | —                                       |
| signup-04      | Welcome aboard Tallow Grove                                       | SIGNUP           | no-anchor / —        | —                                       |
| signup-05      | Your new Copper Finch account has been created                    | SIGNUP           | no-anchor / —        | —                                       |
| signup-07      | Fernfolio registration received - one more step to finish         | SIGNUP           | no-anchor / —        | —                                       |
| signup-08      | Thanks for joining Lark Assembly                                  | SIGNUP           | no-anchor / —        | —                                       |
| signup-09      | Pebble Lantern: complete the signup you started                   | SIGNUP           | no-anchor / —        | —                                       |
| signup-10      | Welcome, new Willow Atlas member                                  | SIGNUP           | no-anchor / —        | —                                       |
| transaction-01 | Your Bramblepath receipt for $18.40                               | TRANSACTION      | no-anchor / —        | —                                       |
| transaction-02 | Wrenbasket order WB-73061 has been confirmed                      | TRANSACTION      | no-anchor / —        | —                                       |
| transaction-04 | Thank you for your purchase - Tallow Grove order TG-5509          | TRANSACTION      | sibling / T5         |                                         |
| transaction-05 | Copper Finch: receipt for your payment on September 16            | TRANSACTION      | remainder / T1       | for your payment on September 16        |
| transaction-06 | We received your order MH-2185 at Moss Harbor                     | TRANSACTION      | remainder / T6       | MH-2185 at Moss Harbor                  |
| transaction-07 | Your monthly Fernfolio invoice is ready                           | TRANSACTION      | no-anchor / —        | —                                       |
| transaction-08 | Payment received: Lark Assembly receipt LA-91807                  | TRANSACTION      | no-anchor / —        | —                                       |
| transaction-09 | Here is your receipt for yesterday's Pebble Lantern purchase      | TRANSACTION      | remainder / T9       | for yesterday's Pebble Lantern purchase |
| transaction-10 | Willow Atlas order confirmation WA-64280                          | TRANSACTION      | no-anchor / —        | —                                       |
| transaction-11 | Clover Circuit invoice CC-11406 is attached                       | TRANSACTION      | no-anchor / —        | —                                       |
| transaction-12 | Dapple Desk: your digital download purchase is confirmed          | TRANSACTION      | no-anchor / —        | —                                       |
| shipping-01    | Your Bramblepath order BP-1938 has shipped                        | SHIPPING         | no-anchor / —        | —                                       |
| shipping-02    | Wrenbasket package WB-2704 was delivered today                    | SHIPPING         | no-anchor / —        | —                                       |
| shipping-03    | Your Juniper Quill parcel is out for delivery                     | SHIPPING         | no-anchor / —        | —                                       |
| shipping-04    | Tallow Grove shipment TG-6651 will arrive on Friday               | SHIPPING         | no-anchor / —        | —                                       |
| shipping-05    | We could not deliver your Copper Finch parcel this morning        | SHIPPING         | no-anchor / —        | —                                       |
| shipping-06    | Moss Harbor: your package has left our warehouse                  | SHIPPING         | no-anchor / —        | —                                       |
| shipping-07    | Delivery rescheduled for your Fernfolio order FF-8721             | SHIPPING         | no-anchor / —        | —                                       |
| shipping-08    | Your Lark Assembly shipment is delayed in transit                 | SHIPPING         | no-anchor / —        | —                                       |
| shipping-09    | Pebble Lantern parcel PL-7311 is on its way to you                | SHIPPING         | no-anchor / —        | —                                       |
| shipping-10    | Your Willow Atlas order was handed to the courier                 | SHIPPING         | no-anchor / —        | —                                       |
| shipping-11    | Clover Circuit: delivery completed for package CC-9507            | SHIPPING         | no-anchor / —        | —                                       |
| shipping-12    | Tracking is available for your Dapple Desk shipment DD-4512       | SHIPPING         | no-anchor / —        | —                                       |
