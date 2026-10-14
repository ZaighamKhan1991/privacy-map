# Public company breach history · v0.4

Privacy Map compares selected personal company domains with a **bundled public snapshot** from [Have I Been Pwned](https://haveibeenpwned.com/). The snapshot in `lib/data/breaches.ts` was actually retrieved on **2026-09-09** and contains **966 retained reports**. It is not a complete list of all breaches. The app makes no request for this comparison, and never sends a user's address, selected domains, or other identifiers to HIBP.

## Source and refresh

The public [HIBP API v3 documentation](https://haveibeenpwned.com/API/v3) describes `GET https://haveibeenpwned.com/api/v3/breaches`. No key, email-address query, or account lookup is used. Metadata is attributed to HIBP under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); it has been filtered and trimmed. Every place showing results includes attribution, the retrieval date, and a user-initiated source link. Clicking that link navigates externally; merely using the comparison does not.

From the repository root, a developer can deliberately run:

```sh
npm run breaches:refresh
npm run format
npm run typecheck && npm test
```

`scripts/refresh-breaches.mjs` makes one request to the fixed public endpoint, rejects redirects, times out after 30 seconds, and caps the response at 10 MiB. It validates, trims, sorts, and atomically replaces the snapshot only after successful processing. A failed request or invalid dataset preserves the previous snapshot. A temporary-file ownership guard prevents concurrent refreshes from deleting each other's work. The script is never invoked by the app, tests, build, or CI. No runtime dependency was added. Review the resulting data diff and update the recorded date/count here when deliberately refreshing.

Each retained record has only `name`, `title`, `domain`, `breachDate`, `dataClasses`, and `isVerified`. Names are unique; fields and the dated wrapper pass strict runtime schemas on import. HTML descriptions, account counts, and address records are absent. Records flagged retired, spam list, fabricated, or with an empty domain are excluded. **Malware and stealer-log records are additionally excluded:** they can describe stolen credentials from infected devices without establishing that the named service was compromised. This tightens the brief's filter to preserve its company-history meaning.

Unverified reports remain, explicitly marked **unverified breach report** with `supported: false`. The app does not turn HIBP's `IsVerified: false` into a claim of a proven company breach. The source's reported `BreachDate` is displayed as an **incident date**, which may be approximate, not as the report's publication date. These are deliberate corrections to the example wording in the brief, based on the API's field definitions.

## Matching and model boundary

Candidates already have reduced sender domains. Matching uses exact string equality with the source's domain; source domains are never reduced to a parent during matching. `acme.example` does not match `sub.acme.example`, `acme.example.co`, or a similar spelling. No fuzzy, substring, or subdomain fallback exists. Domain ownership or service identity may have changed since an incident; a domain match does not resolve that uncertainty.

For each selected personal company, `checkCompanyBreaches` derives a workspace-only check with an `Assessment`, source records, and referenced `ExposureFinding` records:

- Matches: `kind: BREACH`, `outcome: FOUND`, `checkedAt` equal to the snapshot's retrieval date.
- No match: `NOT_FOUND_IN_THIS_CHECK`, with that same date and list size, empty sources/findings, and an explicit limited-negative result in the UI. Never "safe", "clean", or "never breached".
- Every finding has `identityMatched: false`. The supported flag describes the public report's verification, never the user's inclusion. Findings cannot generate a personal score.

`CompanyBreachCheckSchema` checks domain/date/source/finding ownership, unique source references, and assessment consistency. These checks are derived session view state, not bundled catalog entries or saved personal records. The catalog validator still rejects non-NOT_RUN personal assessments and findings in the bundled dataset. Existing AI/broker/personal-address assessments remain not run. Demo uses only its fictional dataset, with no real HIBP matches.

## Required wording

Every matched report row repeats:

> Whether your information was included is not known — this app did not check your address against the breach.

Every result surface states the list's retrieval date and that newer breaches are not included. In v0.4.1, a company has one semantic table: its source, retrieval date, and freshness caveat appear once in the visible caption, while every incident retains the personal-inclusion disclaimer. Incident-date and domain-ownership limitations appear once. At less than 720px, incident dates join report names in the first cell; reported data and limitations remain in the second. Unmatched companies also get an explicit table result with source/date/limited-negative wording. No matching, snapshot, source validation, or network behavior changed.

Breach-reported data classes describe the public report, not the user's data. The map's distinct report marker is a prompt to inspect company history; it does not change the meaning of its mail/manual edges. Overview distinguishes verified reports, only-unverified reports, and companies with no exact match, attributed to HIBP. Its request shortcut includes report-matched companies and retains the uncertainty wording.

Tests cover source filtering, strict snapshot shape, exact matches and near misses, dated negative results, source references, false personal identity matching, unchanged catalog validation/personal scores, and repeated disclaimers. Browser network assertions cover import through company history and request preparation using synthetic data; no HIBP runtime fetch is permitted. See [QA](QA.md).

## Public-record Overview · 2026-09-27

The Overview displays selected companies’ exact-domain reports in the shared semantic `DataTable`: Company (matched domain and report title), Incident date, Reported exposed (bundled data classes), and Verified. At widths below 720px, incident date and verification join the first cell; neither disappears. Three reports per page keep the complete Overview under its unchanged 435-word budget. Previous/Next exposes every report; counts always describe the full selected list.

The unchanged snapshot contains **937 publisher-verified and 29 unverified reports**. Titles distinguish “reported company breach” from “unverified breach report”; the latter also says the data may not originate from that website. Every incident retains `BREACH_DISCLAIMER` exactly once. Attribution, retrieval date and license are shared once per table. All findings remain `identityMatched: false`, and unverified reports remain unsupported.

Above the table, mail-only lists say: “These are companies that sent you mail. That is a trace of contact, not proof you have an account.” Mixed/manual/saved-login lists instead describe a selected list and its sources. The aggregate counts companies, reports, incident-year range, verification split, selected reviewed policies and data-access tasks marked Done by the user. A task is not evidence of sending, a reply or deletion. Trackers never enter this aggregate. No-match copy is explicitly limited to this dated snapshot; missing information is not a clean bill.
