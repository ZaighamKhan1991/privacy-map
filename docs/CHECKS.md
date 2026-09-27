# Workspace check registry

`lib/domain/checks.ts` defines 13 checks, all initially `NOT_RUN`. Overview shows **N of 13 checks run**, an expandable list of unrun checks, and links to individual check details. This counts source types inspected; it is not a completion percentage, a complete data inventory, or a privacy score.

| ID                    | Current transition to RUN                                            |
| --------------------- | -------------------------------------------------------------------- |
| FILE_IMPORT           | A selected mail file finishes parsing successfully                   |
| GMAIL_READ            | An explicitly authorized bounded Gmail read succeeds                 |
| TAKEOUT_ARCHIVE       | Not implemented; real-export verification is pending                 |
| PASSWORD_MANAGER      | An explicitly selected password CSV finishes parsing successfully    |
| BREACH_CATALOG        | Selected personal company domains are compared with the bundled list |
| POLICY_REVIEW         | Remains NOT_RUN                                                      |
| DSAR_GOOGLE           | Remains NOT_RUN                                                      |
| DSAR_META             | Remains NOT_RUN                                                      |
| DSAR_APPLE            | Remains NOT_RUN                                                      |
| AD_PROFILE            | Structured self-report only; never RUN                               |
| OFF_PLATFORM_ACTIVITY | Structured self-report only; never RUN                               |
| OAUTH_GRANTS          | Structured self-report only; never RUN                               |
| BROKER_SEARCH         | Remains NOT_RUN                                                      |

The guided [self-audit](SELF_AUDIT.md) records structured answers in a separate report array. A yes/no or count-band answer renders USER_REPORTED with its report date, never RUN. Couldn’t find it renders NOT_RUN. Skipping a fresh step and opening a link leave it NOT_RUN; skipping does not erase an earlier explicitly recorded answer. Overview keeps self-reported totals separate from N-of-13 app-performed coverage. None contribute to scores.

Opening a picker, cancellation, failure, opening instructions, or marking a request done never records a run. Preselecting, unticking, adding a batch, rejecting, and removing companies do not run a source check or refresh its date. FILE_IMPORT, GMAIL_READ, and PASSWORD_MANAGER leave NOT_RUN only after the app actually completes the corresponding read, including a successful read with no suggestions. The inverted review queue does not change these transitions. A successful parse with zero candidate domains still performed a check. A limited Gmail read is still limited; RUN does not imply that every message or every account was checked.

The workspace stores at most one run record per app-performed kind: ID, RUN, and date. The breach date is the fixed bundled list retrieval date, not a fresh live-check date. Other dates come from the completed read. Repeated checks replace that source's date. Removing a company or forgetting its pending import does not erase historical runs; Clear all app data does. Demo state stays separate.

The registry does not change bundled Assessment validation. Real and fictional bundled datasets still require NOT_RUN assessments and reject personal observed evidence/findings. There is no manual mark-run control. Personal scores remain null and fictional demo scores remain unchanged.

Check history is session-only unless the updated second import-saving consent is explicitly accepted. Older mail-saving consent does not silently authorize it. See [SECURITY](../SECURITY.md) for the exact stored fields and failure behavior.

## Takeout scope still pending

The sprint brief requires inspecting a real export layout **before coding**. A local extracted-export path has been requested and not supplied, so no Takeout reader or holding claim is implemented. This check remains visibly Not run.

The planned scope is autofill/address/payment presence and counts, plus third-party connected-app candidates with separate provenance. Values such as addresses or card details must never be retained, displayed, or logged. Browsing history is excluded. Passwords.csv must never be read automatically from an archive; it requires the separate explicit [saved-login import](PASSWORD_IMPORT.md). Takeout must use its own evidence wording and must not automatically complete DSAR_GOOGLE or OAUTH_GRANTS. Actual filenames and structures remain unverified.
