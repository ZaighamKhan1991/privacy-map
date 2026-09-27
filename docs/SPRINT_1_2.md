# Sprint 1 and 2 implementation notes

## Navigation diagnosis recorded before the disclosure fix · 2026-09-13

Baseline: repository root confirmed, clean working tree at `487f5ba`, app v0.4.1. The table brief was already implemented (146 unit tests / 66 browser tests), rather than the older counts in the sprint brief. No real mailbox was used for this diagnosis.

The isolated Chrome matrix ran against the existing production export before changing navigation behavior: 12/12 desktop scenarios passed. Each synthetic Gmail read returned `acme.test` and `spotify.com`. Plain Remember was enabled in both consent groups, and the separate import-saving flag was varied. Matrix E–H were repeated with the flag off and on.

| Scenario                                     | Confirmed map entries after return | Pending queue               | Gmail connection |
| -------------------------------------------- | ---------------------------------- | --------------------------- | ---------------- |
| A · imports off, in-app Map → Overview → Map | 2 retained                         | Empty after confirming both | Cleared          |
| B · imports off, reload                      | 0                                  | Empty                       | Cleared          |
| C · imports on, in-app navigation            | 2 retained                         | Empty after confirming both | Cleared          |
| D · imports on, reload                       | 2 restored                         | Empty                       | Cleared          |
| E · confirm none, navigate away and return   | 0, as expected                     | Both retained in session    | Cleared          |
| F · confirm one, navigate away and return    | 1 retained                         | Other suggestion retained   | Cleared          |
| G · file/Gmail source switch and return      | 2 retained                         | Empty after confirming both | Cleared          |
| H · demo and back                            | 2 retained                         | Empty after confirming both | Cleared          |

H1 is reproduced: narrower storage consent deliberately excludes import-only companies on reload. H2 needs correction: pending suggestions are lost on reload/Forget, **not** ordinary in-app navigation; they live in the workspace provider. H3 is reproduced: the Gmail token belongs to the import component and is disposed on leaving it. Returning to existing confirmed companies does not require reading Gmail again. These findings explain loss on reload and the connection prompt; the reported loss on ordinary in-app navigation was not reproduced.

No storage alerts, conflict reversion, or render errors occurred in the matrix. Existing provider tests separately cover H4/H5's remote-save adoption and conflict pause; no new defect was established there. The fix is therefore disclosure and recovery, preserving consent and token disposal. It must not silently enable persistence or erase the pending queue on navigation.

## Preconditions still outstanding

- The rate-limit brief explicitly requires the failed real Gmail request's machine-readable reason before editing. That response was not available in the existing tab; it has been requested. A live 1,000-message re-test cannot be claimed until performed.
- The Takeout brief explicitly requires checking a real export layout before coding its reader. The path to that export has been requested. No guessed archive layout is treated as verified.

These prerequisites do not prevent the navigation disclosure, check registry, and separately chosen password CSV work.

## Implemented behavior

- App navigation and source buttons warn when leaving active Gmail access, pending suggestions, or unsaved import-only selections. The panel offers Settings to review saving, continue for this session, or keep reviewing; it never enables saving itself. An inline notice also appears before browser Back. Back preserves the provider's queue; it is not trapped by a custom modal. Reload/close requests the browser-native warning where supported, including after leaving the import route.
- The [13-check registry](CHECKS.md) is workspace state with a navigable unrun list. Only completed supported operations record a run. Takeout and the eight non-app-performed checks stay Not run.
- The explicit [password CSV source](PASSWORD_IMPORT.md) has its own warning, bounded URL-only parser, candidate origin, and ACCOUNT/LIKELY basis. No credentials or full URLs are retained; no candidate auto-confirms.
- Existing v2 mail consent remains narrower. The updated second choice explicitly permits the new source and check history. The key is unchanged; pending queues are never saved. Strict runtime validation and cross-tab private selections/progress remain covered.

The table redesign was already present and is retained. This update does not change Gmail API pacing, retry handling, OAuth scopes, or token storage. It does not implement a Takeout archive reader. The sprint's complete definition of done and live-account verification therefore remain outstanding.
