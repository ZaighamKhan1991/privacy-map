import type { ImportCandidate } from '../import/models';
import { earlierClassifier, inferenceSignals } from '../import/inference';

// Counts describe retained, confirmed reads only, never complete or authenticated inbox access.
export function mailSummary(candidates: ImportCandidate[]) {
  const mail = candidates.filter((c) => c.origin?.kind !== 'PASSWORD_MANAGER');
  const counts = mail.map((c) => c.messageCount).sort((a, b) => b - a);
  const total = counts.reduce((sum, n) => sum + n, 0);
  let accumulated = 0,
    concentrated = 0;
  while (concentrated < counts.length && accumulated < total * 0.6)
    accumulated += counts[concentrated++]!;
  return {
    senders: mail.length,
    concentrated,
    percent: total ? Math.round((accumulated / total) * 100) : 0,
    transactional: mail.filter((c) =>
      inferenceSignals(c).some((s) => s === 'TRANSACTION' || s === 'SHIPPING'),
    ).length,
    earlier: mail.filter(earlierClassifier).length,
  };
}
