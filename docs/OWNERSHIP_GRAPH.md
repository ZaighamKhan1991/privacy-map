# Ownership and holding weight

## Reviewed ownership

Map → Ownership groups only entries with a reviewed, exact company-ID/domain/parent binding in `lib/domain/ownership.ts`. The company page shows the same result and a hardened source button. Existing catalog parent text alone is insufficient. Discovered domains and unreviewed catalog entries say **Owner not reviewed**. There is no general domain-to-owner lookup, substring inference, or use of the tracker-owner dataset to fill these gaps.

Three of twelve catalog parents were reviewed on 2026-09-13:

| Product/company | Parent    | Inspected source                                                                                                                                                                           | Short excerpt                        | Applicability                                                                              |
| --------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------ |
| Gmail           | Google    | [Google products](https://about.google/products/)                                                                                                                                          | “Gmail”                              | Product-brand parent; not an ultimate holding-company or account-controller determination. |
| Outlook         | Microsoft | [Microsoft Outlook](https://www.microsoft.com/en-us/microsoft-365/outlook/email-and-calendar-software-microsoft-outlook)                                                                   | “Microsoft 365 apps”                 | Outlook product identity, not a particular account's controller.                           |
| LinkedIn        | Microsoft | [Microsoft DMA compliance report, PDF page 76](https://www.microsoft.com/content/dam/microsoft/mscle/documents/presentations/Microsoft_DMA_Compliance_Report_LinkedIn_Section_2_Annex.pdf) | “LinkedIn is a Microsoft subsidiary” | Corporate ownership does not establish personal disclosure.                                |

The structure labels read **is owned by**, using separate gold double rules rather than subject-evidence line styles. Ownership is not a data-sharing claim, personal holding, request recipient, policy recipient, or score input. No policy review date changed.

## Graph decision: Option A

Keep deterministic positions, row-scaled height, a minimum visible edge of 24px, and existing pan/zoom/fit behavior. No force simulation, perpetual animation, node-size change, or dependency was added. Ownership is a separate grouping alongside Category and Holdings.

On the personal evidence graph, only **stroke width** adds a new encoding. Distinct inferred holdings are counted once, Likely contributes 2 units and Possible 1. Width is `1.4 + min(8, units) × 0.5`. This cap keeps the diagram legible and is not a score. Group widths sum their members' units before applying the same cap; inspect the accessible company list for exact holding/likely/possible counts. The legend explains the calculation and cap.

The original provenance channels remain unchanged: solid for manually added, blue dotted for import evidence, dashed for fictional demo. Demo width is unchanged. A thick line means more inferred holdings, **not greater certainty**. No evidence yields the thinnest line, not a claim of safety. Holding inference rules remain those in [HOLDINGS](HOLDINGS.md); ownership, trackers, self-audit answers and task completion contribute no weight.
