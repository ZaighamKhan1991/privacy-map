# Classifier provenance: historical limit and prospective check

The published commit `853f72944d43493d5c509bfb28bdf22af3360d49` changed both `tests/fixtures/heldout.ts` and `lib/import/subject-signal.ts`. The existing history checker therefore failed on the unmodified repository snapshot.

The classifier report describes a separately authored synthetic set, but Git history at that snapshot cannot establish independent creation or the order of development and evaluation. The set is small and synthetic regardless. Do not describe the repository history as proof of blind validation.

The checker now acknowledges only that exact historical commit, prints a warning for it and rejects any other commit that edits both artifacts. No fixture, classifier rule, result or history was changed. This is a transparent baseline exception, not a repair of historical evidence. A successful check means no _additional unacknowledged combined commits_ were found; it does not prove that developers never inspected a test set.

Future evaluations should record a frozen corpus and its provenance before measuring it, preserve misses, and avoid tuning against that frozen set. A new dataset should have a separate introduction commit. Existing per-entry hashes and regression checks remain in place.
