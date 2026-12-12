# Contribution and development notes

Privacy Map is maintained in Zaigham Khan's personal repository. Development includes AI assistance. Repository contents and commit history should not be interpreted as a claim that every line was independently written by one person.

The source and [architecture notes](ARCHITECTURE.md) make the project's decisions reviewable: local processing, explicit confirmation, separate persistence consent and conservative inference. The [classifier report](CLASSIFIER_V2.md) records the project owner's decision to retain the conservative rewrite after reviewing its recall limitation. That is evidence of a product tradeoff; it does not establish sole implementation authorship.

The December 2026 presentation and CI update was implemented with Codex assistance. It reorganizes documentation, adds architecture/contribution notes and automates existing checks. It also records an explicit historical exception in the provenance checker; see [the limitation](PROVENANCE.md). It does not change classifier rules, held-out examples, application behavior or historical evaluation results.

Contributors should use synthetic inputs, preserve source attribution, keep raw private imports out of fixtures, and document both useful outcomes and failures. New classifier work must preserve the existing frozen evaluation history and explain how any new evaluation data was separated from development.
