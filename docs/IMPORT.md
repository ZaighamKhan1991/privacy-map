# Local mail import · v0.4

File import remains a local, network-free path. Optional [direct Gmail header reading](GMAIL_SETUP.md) is separately authorized. Both feed the same explicit review queue and the same qualified [holdings estimates](HOLDINGS.md).

Personal scores stay null. v0.4 adds local [company breach history](BREACHES.md) and [request templates](REQUESTS.md), without an address lookup, backend, or automated sending. Existing explicitly opened official source/control links retain their protections.

## Try it

1. Run the web app and open **Settings → Import mail export**.
2. In [Google Takeout](https://takeout.google.com), deselect all products and select Mail only. Request the export, download it, and unzip it on your own device. Select the extracted `.mbox` file in Privacy Map.
3. Review each sender domain, signal patterns, and possible holdings. Confirm individually or preview **Confirm all N strong matches**; domain/signal filters also offer a filtered batch. The panel lists the exact candidates and whether each adds a company or attaches evidence. Confirm the panel to add them. Weak matches start collapsed. Nothing is added automatically.
4. Open a confirmed company's import evidence to see the domain, source, count, and date. The separate inference card explains retained patterns, confidence, and limitations. Subjects, addresses, filenames, and bodies are absent.
5. **Forget this import** cancels reading and clears unconfirmed suggestions and the summary. Confirmed selections and rejection decisions remain. **Settings → Clear all app data** removes those too; it cannot delete your original export or data held by a company.

Use a small Mail selection first. The original downloaded archive may contain full messages and attachments; this app does not remove or change it. [Google's export guidance](https://support.google.com/accounts/answer/3024190?hl=en) describes preparing and downloading an archive.

## What is observed

A message in a supplied file is a trace of contact, with uncertain authenticity. It does not verify an account, present data holding, data transfer, breach, broker listing, or AI exposure. Exports can be altered, messages forwarded, and sender headers spoofed. “Strong” means an English subject pattern matched, not that the sender or relationship was authenticated.

| Signal           | Case-insensitive patterns                                                  | Strength |
| ---------------- | -------------------------------------------------------------------------- | -------- |
| ACCOUNT_RECOVERY | reset your password; password reset; verify your email; confirm your email | Strong   |
| POLICY_NOTICE    | privacy policy; terms of service; terms of use; changes to our terms       | Strong   |
| SHIPPING         | has shipped; out for delivery; your delivery; tracking number; on its way  | Strong   |
| TRANSACTION      | receipt; invoice; order confirmation; your order                           | Strong   |
| SIGNUP           | welcome to; thanks for signing up; your new account                        | Medium   |
| BULK             | other subjects, including missing or unsupported encodings                 | Weak     |

Each message receives its highest-priority matching class. Within a read, domains deduplicate while retaining the sorted unique signal union, strongest class, and message count. Re-import replaces the unconfirmed queue, preserves previous confirmations and rejections, and does not invent cross-file totals or refresh evidence dates on already confirmed records. Rejection decisions survive reload only when separate import saving is enabled. Old records without the union retain only their known strongest signal; discarded information cannot be reconstructed.

Exact catalog service-domain matches reuse that service's ID. Parent-company domains do not inherit product policies: `google.com` does not become Gmail. Other domains become workspace-only companies with deterministic, reversible hex domain IDs, `reviewed: false`, and category Unknown. Users may label their category; no policy facts or control URLs are inferred. Catalog and demo fixtures remain separate and unchanged.

Confirmed selections use USER_ADDED evidence for the user's explicit choice, with a separate OBSERVED/USER_SPECIFIC import source attached. The graph shows blue dotted lines when validated import evidence is attached, solid lines for manual selections, and fictional dashed lines in demo. Groups can contain mixed origins; a blue group line means at least one member has mail evidence. Open a group to inspect individuals. Personal grouping defaults to qualified holdings estimates above ten nodes; category grouping remains available. No unconfirmed suggestion has a subject-map edge. Null excerpts use the existing “No supporting excerpt available.” presentation.

## Implementation and limits

- `lib/import/mbox.ts` consumes a File API stream using TextDecoder, bounded 64 KiB processing slices and event-loop yields with progress. It never calls `file.text()` or builds a string for the entire file. Raw chunks and bounded line prefixes exist transiently while reading; bodies and attachments are neither interpreted nor retained in application state.
- Only From and transient Subject headers are collected. The brief's From-only instruction is interpreted together with its mandatory subject classification: subjects are read for classification, then discarded. No raw headers enter evidence, state, storage, UI, or logs.
- Canonical date-bearing MBOX `From ` envelope separators are recognized. Escaped `>From` body lines are not separators. MBOX is a family of formats; [RFC 4155](https://www.rfc-editor.org/info/rfc4155/) documents that variation. This is not a full MIME parser. Unescaped body text exactly imitating a separator can create a false candidate; confirmation and authenticity limitations still apply.
- Folded headers and common RFC 2047 B/Q subjects are supported. RFC ftext header names may include punctuation such as underscore, dot, and plus; malformed auxiliary lines are skipped. Duplicate From/Subject and oversized headers remain malformed. Display names containing an @ no longer invalidate a separately extracted single address. Single ASCII mailbox syntax is conservative; ambiguous multiple senders and exotic addresses are still rejected. No HTML or remote content is rendered.
- Maximum retained line: 16 KiB; message header collection: 64 KiB; distinct sender candidates per file: 2,000. Exceeding the domain limit fails the import without returning partial results. Confirmed imports and rejection decisions each have a 2,000-record workspace cap. Clear app data to reset decisions. There is no whole-file size limit, but multi-GB throughput and memory profiles have not been measured.
- Domain reduction includes `co.uk`, `org.uk`, `ac.uk`, `com.au`, `co.jp`, `co.nz`, `co.in`, and `com.br`, plus the v0.4 generic second-level fallback `co/com/net/org/ac/gov/edu/or/ne/go` when at least three labels exist. This prevents common collapses such as unrelated `co.za` companies. It is deliberately not the full Public Suffix List; private-hosting and uncommon suffixes may still misgroup senders. Unicode addresses may be skipped. Review every candidate. Previously merged confirmations cannot be reconstructed automatically; remove an affected company and review a new import if needed.
- Bulk confirmation validates every exact pending candidate in one reducer event. Duplicate/stale candidates, invalid records, or a batch exceeding the 2,000-confirmation cap leave the workspace unchanged. The preview reports capacity/staleness and adds none; there is no auto-confirm option.
- `lib/data/senders.ts` contains the brief's delivery-platform exclusions, applied before domain reduction, including the two Google notification subdomains. Common personal mail hosts are also excluded to avoid suggesting a correspondent's email provider as their company. This intentionally misses some genuine relationships; it is not complete footprint discovery.
- Cancel, Forget, route unmount, and mode changes abort the reader. Failures do not add partial results or erase earlier decisions. Review is paged in groups of 20; weak matches are opt-in to view. Native shows an explicit web-only message.

## Persistence and review

See [SECURITY.md](../SECURITY.md) for the exact v2 record, separate consent, URL/history implications, cross-tab conflicts, and failure behavior. The review queue and parse summary are always session-only. A v1 copy is not silently migrated. No new runtime dependency is required for import; only SDK-compatible Expo/Router patch versions were updated after Doctor reported them.

New tests cover streaming/folding, signal patterns, exclusions, dedupe, malformed input, cancellation, confirmation/rejection, strict ownership validation, separate storage consent and revocation, pending edit conflicts, no import uploads, modal notices, and small-screen layout. Synthetic messages only are used in tests. See [QA.md](QA.md) for results and the remaining unverified platforms.
