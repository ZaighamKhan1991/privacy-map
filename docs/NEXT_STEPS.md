# The smallest next experiment

First finish reviewing and committing this local v0.1 in GitHub Desktop. No integration below is part of this release.

## 1. Private, explicitly consented Gmail sender-metadata discovery

Build one private experiment with one consenting test account. Before requesting any permission, show the exact metadata requested, purpose, retention, deletion path, and how to revoke access. Review Google's current permission and verification requirements before choosing scopes. Do not request full inbox content merely to simplify implementation.

Use a server boundary for credentials and tokens. Keep the frontend free of secrets. Bound the time range and message count, redact logs, avoid retaining raw addresses unless justified, provide a real deletion mechanism, and test revocation and provider failures.

Return candidate service relationships with source provenance and uncertainty. **An email sender does not prove an account or a transfer.** Shared email-delivery domains must not be assigned to the delivery platform as the user's company. Leave ambiguous senders unresolved and ask the user to confirm candidates. Keep imported observations separate from manual selections. Do not create a privacy score from sender counts.

Success criterion: one user can consent, review a small set of traceable sender-derived candidates, reject incorrect matches, revoke access, and delete the experiment's stored data. A failed provider response must remain an explicit error or NOT_RUN result.

## 2. Separately, one consented AI/search exposure check

Only after the first experiment is reviewed, design a separate consent screen for one bounded public-source check. Specify what identity context will be sent to which provider. Use server-side credentials, explicit consent, limited retention, and no sensitive information in logs.

Distinguish user-supplied identity hints from **newly discovered information**. Repeating an employer supplied in the prompt is not discovery. Require accessible sources, short excerpts, timestamps, and identity matching before marking FOUND. Same-name results, unsupported claims, unavailable sources, and identity mismatches remain inconclusive. Deduplicate facts across systems. Keep NOT_RUN, NOT_FOUND_IN_THIS_CHECK, INCONCLUSIVE, and ERROR distinct.

Discoverability through AI-assisted search does not establish inclusion in model training. Do not draw training edges or imply a model's private training history can be inspected.

These are two separate experiments, not authorization to connect accounts or deploy this app. Do not add brokers, breaches, automated removal, subscriptions, or broad crawling while evaluating them.
