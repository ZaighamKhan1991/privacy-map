# Next steps after Sprint 3 / tracker work

Try the new flow with a small, deliberately chosen mail sample: review a sender's possible holdings, inspect its dated company breach history, and prepare a data-access request. Verify the privacy contact through the company before filling placeholders in your own mail app. Privacy Map sends nothing and does not receive the company's reply. A company-provided response is the next source that could clarify actual holdings; mail patterns alone cannot do that.

The latest status is in [SPRINT_3_5](SPRINT_3_5.md). Guided self-audit, reviewed ownership grouping, inferred-holding line widths, and a limited public website-request snapshot are now available. Use [SELF_AUDIT](SELF_AUDIT.md), [OWNERSHIP_GRAPH](OWNERSHIP_GRAPH.md), and [TRACKERS](TRACKERS.md) to interpret their limits.

Three inputs remain outstanding: the missing v0.2 Part B §§5–6 for the exact personal floor score; the real failing Gmail 403 `error.errors[0].reason`; and an inspectable real Takeout export layout. The latter is a prerequisite to Sprint 5’s other provider exports and response-named recipient edges. Do not infer any of these missing inputs. Provider exports must be verified individually, retain no identity values, and never unlock SOLD_TO/TRAINED_ON.

## Independent review

Run the checks in [QA](QA.md) and inspect [IMPORT](IMPORT.md), [HOLDINGS](HOLDINGS.md), [BREACHES](BREACHES.md), [REQUESTS](REQUESTS.md), and [SECURITY](../SECURITY.md). Give a reviewer the complete working tree, including untracked files, with synthetic mail only. The historical [review handoff](AI_REVIEW_HANDOFF.md) has a current-scope note; its Part A body is not a description of the entire v0.4 app.

Review parser attribution, signal unions, source and inference separation, company-versus-personal breach claims, exact matches and limited negatives, guessed request contacts, atomic bulk confirmation, storage consents, and cross-tab conflicts. Check false matches on unfamiliar/private-hosting suffixes and previously merged records before trusting imported company counts. Validate that no real addresses, subjects, templates with filled identity, or access tokens persist or leave through hidden requests.

## Remaining verification

The user reported a successful live Gmail read before v0.4; automated implementation tests use mocked Google authorization and synthetic headers. An agent-observed live OAuth/consent/read/revocation cycle, actual provider failures, and public Google verification remain unverified. Use [GMAIL_SETUP](GMAIL_SETUP.md) for a private test. Preserve or intentionally clear session-only results before reloading; never assume the application source folder contains personal results.

Native iOS/Android, real touch devices, VoiceOver/TalkBack, Safari/Firefox, and multi-GB MBOX performance need separate validation. The parser uses English patterns, a suffix heuristic rather than a full Public Suffix List, and conservative ASCII addresses. It will miss and may misgroup relationships. Local storage remains unencrypted with a non-atomic cross-tab race window; sessionStorage-blocked failure breadcrumbs and bundle-evaluation errors remain known limits.

The public breach snapshot must be deliberately refreshed and reviewed by a developer using `npm run breaches:refresh`. It is never fetched by the app, so newer reports will not appear until an updated build includes them. Missing matches are not evidence that a company has never been breached. Review the outstanding dependency advisories before any public distribution.

## Separate future decisions

Personal scoring is now authorized by the Sprints 3–5 brief but awaits the referenced original specification. Do not substitute guessed weights or thresholds. App-performed N-of-13 check coverage is separate from a score, and self-audit reports, ownership, public website requests and task completion must never change the number. Independent review of the floor, monotonicity, coverage threshold and arbitrary-version labeling remains necessary.

The specified company-response imports are authorized only after their stated real-export prerequisites. Another mail provider, personal breach-address lookups, background reads, AI/search, or broker/removal integrations need separately designed consent, identity/source validation, minimal retention, and failure behavior. Public search cannot establish a model's private training history. This roadmap authorizes none of those integrations. Commit, push, merge, or deploy only when the user explicitly asks.
