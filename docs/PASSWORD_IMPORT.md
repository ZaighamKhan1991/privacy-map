# Saved-login CSV import

Choose **Import saved logins** on the import screen. This is an explicit file choice, separate from mail and any future archive reader. The warning appears before the picker: a password CSV contains readable secrets; use it only for this local import, then delete the exported CSV while keeping the password manager itself. The app does not delete the original file.

## Supported input and processing

The parser detects exactly one URL column by a case-insensitive header: `url`, `website`, or `login_uri`. Synthetic fixtures cover the common Chrome, Firefox, 1Password, and Bitwarden shapes. This does not promise support for every exporter version. An absent or ambiguous URL header fails visibly; column positions are never guessed.

`lib/import/passwords.ts` scans CSV separators as bytes. Only header names and the selected URL field are decoded. Username, password, note, OTP, and other non-URL fields are not decoded into values, row objects, or result state. Raw file chunks necessarily exist transiently in JavaScript memory; garbage collection is not a secure-erasure guarantee. The parser handles UTF-8 BOM, CRLF, quoted commas/newlines, and escaped quotes across chunk boundaries. Ambiguous or malformed CSV fails without partial suggestions.

Only HTTP(S) URLs without embedded credentials are accepted. They become validated registrable domains through the existing domain parser and exclusion list. Full URLs, paths, query strings, filenames, and credential values do not enter workspace state, evidence, logs, or storage. Duplicate domains share a row count. Invalid URLs and excluded domains have separate skip counts. No file upload, network request, third-party parsing service, or new runtime dependency is involved.

Bounds: 64 MiB per file, 1 MiB per row, 100,000 rows, 128 columns, 256 bytes per header field, 8,192 bytes per selected URL, and 2,000 unique domains. The scanner yields every 32 KiB and responds to cancellation, including a stalled stream. A structural or limit failure publishes nothing.

## Evidence and review

Each candidate has `origin: { kind: 'PASSWORD_MANAGER', urlColumn }`, a domain, `CREDENTIAL_SAVED`, row count, and import date. The schema binds this origin exclusively to that signal. Candidates require the existing explicit confirm/reject flow; a successful parse never automatically adds a company.

The holding is `ACCOUNT` / `LIKELY`, with the exact basis: **A saved login for this site exists in the file you provided.** A credential may be stale, shared, or belong to someone else. No third confidence level, verified account, email-address holding, or company policy fact is inferred from this source. Evidence and table captions name the saved-login file instead of inheriting mail wording.

The existing workspace supports one confirmed source record per company. Re-importing an already confirmed or rejected domain does not overwrite that decision or attach a second source. Explicitly remove and re-import a company to replace its source; this also removes its local task progress. Source-history merging is not implemented.

## Consent and verification

New imports and check history start in session memory. Plain Remember does not save them. Older v2 mail-saving consent remains mail-only. Settings explains the expanded fields and offers **Allow saving new import sources**; accepting that choice, or enabling the updated second opt-in, writes `importConsentVersion: 2` under the existing v2 key. Password-derived rejections and action progress follow the same boundary. Pending suggestions and parse summaries are never saved.

Synthetic unit and Chrome browser tests cover the four header shapes, escaped/chunked input, limits, cancellation, secret exclusion, explicit review, zero import requests, source-specific evidence, consent renewal, and remote-save preservation. No real password file or native device was tested. See [SECURITY](../SECURITY.md), [checks](CHECKS.md), and [QA](QA.md).
