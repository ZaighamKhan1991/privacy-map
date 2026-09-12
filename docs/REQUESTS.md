# Generated data requests · v0.4

Every selected **personal** company, whether catalog or discovered, receives two generic actions: **Request your data** and **Request deletion**. These templates are generated locally and labeled separately from the six source-reviewed catalog controls. Fictional demo companies retain their authored local sample actions; real-law/contact templates are intentionally limited to the personal workspace.

`lib/domain/requests.ts` defines a separate strict `RequestActionSchema`. Generated actions do not invent a reviewed `PrivacyAction`, source, contact, or privacy-policy URL. Only exact selected-company action IDs can acquire progress or survive persistence.

## Prepare, then decide in your own mail app

The template includes `[YOUR FULL NAME]` and `[THE EMAIL ADDRESS YOU USE WITH THEM]`. Privacy Map has no identity inputs and never collects or saves filled-in text. It substitutes only the validated company domain. Names, addresses, birth dates, and other identity fields cannot enter these actions or the saved workspace.

The suggested `privacy@<domain>` destination is explicitly **an unverified convention**. The user is directed to find the correct contact through the service's own app or a trusted bookmark. An address on a company domain need not exist or be its privacy contact. The app invents no policy URL and performs no background lookup.

**Copy request text** writes the placeholder template to the user's clipboard after a click; failures offer manual selection. **Open email draft** builds an encoded `mailto:` URL and asks the user's mail app to open it; this does not send a request. It retains `noopener`, `noreferrer`, and no-referrer on web. Reviewed web source/control links retain their existing HTTPS-only helper; `mailto:` is restricted to the dedicated validated-domain template builder. There is no arbitrary URL input. Native draft behavior has not been verified.

Choosing these controls deliberately transfers the generic text to the clipboard or mail handler. Fill placeholders and confirm the recipient there, after checking the company's policy. Mail-app/browser-handler behavior and eventual delivery cannot be verified by Privacy Map. Deletion text warns that exceptions may apply; the deletion panel notes the possible loss of accounts, purchases, and saved content.

## Legal basis and status

Templates reference access under GDPR Article 15 and erasure under Article 17 **where applicable**, and CCPA access/know or deletion rights as an alternative where applicable. They acknowledge limits/exceptions and secure identity verification through the company's official process. They do not assert universal jurisdiction, invent a deadline, or guarantee deletion. Basis reviewed for this generic wording: [official GDPR text](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng) and [California Privacy Protection Agency FAQ](https://cppa.ca.gov/faq), inspected 2026-09-09. This is starting text, not a jurisdiction-specific legal assessment.

The existing `NOT_STARTED`, `OPEN_REQUESTED`, and `DONE` statuses apply. Opening/copying does not complete a task. Opening a draft requests `OPEN_REQUESTED`; an already completed task stays done until explicitly reopened. Completion remains self-reported and proves neither sending, receipt, deletion, nor resolution of an exposure. No score or breach result changes.

Status is session-only by default. Remember saves generated status for manual catalog companies; import-only companies and their status require the additional import-saving consent. Only action IDs/status values are persisted, never template bodies, recipient addresses, identity fields, or mailto URLs. Removing a company clears its generated progress. Turning off import saving removes that progress from the saved copy along with the import-only selection. Existing storage failure and cross-tab conflict notices apply.

Tests cover every catalog company's generated pair, template/URI safety, action ownership, consent projection, status restoration/removal, copied text, draft attributes, absent identity inputs, and no automatic completion or sending. See [QA](QA.md).
