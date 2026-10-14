import type { ImportCandidate, Signal } from './models';

export const EARLIER_CLASSIFIER_CAPTION =
  'Classified by an earlier version of the mail reader — re-import to refresh. Earlier billing and postal-address signals are excluded from estimates.';
export const earlierClassifier = (candidate: ImportCandidate) =>
  candidate.origin?.kind !== 'PASSWORD_MANAGER' && (candidate.classifierVersion ?? 1) < 2;

// A presentation-time projection, never a rewrite of retained classification provenance.
// Keep the holdings mapping unchanged; preserve an email trace if every signal is excluded.
export function inferenceSignals(candidate: ImportCandidate): Signal[] {
  const signals = candidate.signals ?? [candidate.signal];
  if (!earlierClassifier(candidate)) return signals;
  const permitted = signals.filter((s) => s !== 'SHIPPING' && s !== 'TRANSACTION');
  return permitted.length ? permitted : ['BULK'];
}
export function isClassificationRefresh(candidate: ImportCandidate, previous?: ImportCandidate) {
  return (
    !!previous &&
    earlierClassifier(previous) &&
    candidate.classifierVersion === 2 &&
    candidate.origin?.kind !== 'PASSWORD_MANAGER' &&
    candidate.domain === previous.domain
  );
}
