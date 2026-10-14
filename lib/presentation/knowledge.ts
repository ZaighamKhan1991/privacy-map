import { inferHoldings } from '../domain/holdings';
import type { Signal } from '../import/models';

export function knowledgeAmount(signals: Signal[] = []) {
  const holdings = inferHoldings(signals);
  const likely = holdings.filter((h) => h.confidence === 'LIKELY').length;
  const possible = holdings.length - likely;
  return { count: holdings.length, likely, possible, units: 2 * likely + possible };
}
export function knowledgeStroke(units: number) {
  return 1.4 + Math.min(8, Math.max(0, units)) * 0.5;
}
export function knowledgeCounts(signals: Signal[] = []) {
  const { count, likely, possible } = knowledgeAmount(signals);
  return `${count} inferred holding${count === 1 ? '' : 's'} · ${likely} Likely · ${possible} Possible`;
}
export function knowledgeText(signals: Signal[] = []) {
  const { count, likely, possible } = knowledgeAmount(signals);
  return `${count} inferred holding${count === 1 ? '' : 's'} · ${likely} Likely · ${possible} Possible. ${count ? 'More holdings make a thicker line, not a more certain claim.' : 'No holding evidence; the thin line does not mean safety.'}`;
}
