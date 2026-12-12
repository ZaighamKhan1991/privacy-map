# Architecture and decisions

## Responsibility boundaries

`app/` owns routes; `components/` owns reusable presentation. `lib/import/` handles bounded file parsing, candidate validation and confirmation. `lib/gmail/` implements user-triggered metadata access. `lib/domain/` owns models and pure derivations. `lib/workspace-context.tsx` coordinates state transitions, and `lib/storage/` owns explicit opt-in persistence.

The bundled catalog, fictional demo and imported candidates have different provenance and meaning. A contact signal is not a verified account, policy statement or disclosure event. UI components preserve these distinctions instead of collapsing them into a personal risk score.

## Why process files locally?

Local processing avoids sending raw mail or password-manager exports to an application backend. It also limits server operations and simplifies reproducible demonstration. The tradeoffs are browser memory/runtime limits, imperfect export compatibility and no cross-device synchronization. Parsers must bound input and support cancellation; local processing alone is not a security guarantee.

## Why separate confirmation from persistence?

Parsing creates suggestions in a session-only queue. Explicit confirmation controls which suggestions become workspace entries. Separate saving consent controls which confirmed details reach local storage. This prevents a successful parse from silently becoming durable retention. The cost is additional state transitions, migration checks and visible handling of storage failures and tab conflicts. See [security](../SECURITY.md) for the exact guarantees and limitations.

## Why keep the classifier conservative?

An incorrect transaction or shipping inference can present an unsupported personal holding. The classifier therefore uses narrow English event patterns and a list-mail gate. This choice reduces false positives on the recorded synthetic negative set but misses most held-out positives. The [evaluation](CLASSIFIER_V2.md) reports that loss explicitly. It is a tradeoff, not evidence of satisfactory recall or a recommendation for other domains. Future improvements need development data separate from a newly frozen evaluation set.

## Verification boundaries

Unit tests exercise schemas, state, parsing and derived results. Browser journeys exercise the actual exported web app at desktop, mobile and narrow viewports with synthetic fixtures. Gmail tests use mocks. CI executes the configured tests; passing cannot establish real mailbox accuracy, native-device support or source-data freshness. Dataset refreshes remain deliberate developer operations.
