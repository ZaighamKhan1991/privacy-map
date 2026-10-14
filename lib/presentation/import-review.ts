import type { ImportCandidate, MonthRanges } from '../import/models';
import { signalStrength } from '../import/models';
export const REVIEW_SORTS = [
  'Signal strength',
  'Newest envelope month',
  'Oldest envelope month',
] as const;
export type ReviewSort = (typeof REVIEW_SORTS)[number];
export const ENGLISH_RESULT_CAPTION =
  'Subject matching recognises English patterns only. Other languages may appear as Other email; that does not mean you have no account.';
export function sortReview(candidates: ImportCandidate[], ranges: MonthRanges, sort: string) {
  return [...candidates].sort((a, b) => {
    if (sort !== 'Signal strength') {
      const field = sort === 'Newest envelope month' ? 'lastMonth' : 'firstMonth';
      const left = ranges[a.domain]?.[field],
        right = ranges[b.domain]?.[field];
      if (!left || !right) return left ? -1 : right ? 1 : a.domain.localeCompare(b.domain);
      const order = left.localeCompare(right) * (sort === 'Newest envelope month' ? -1 : 1);
      if (order) return order;
    }
    return sort === 'Signal strength'
      ? { Strong: 0, Medium: 1, Weak: 2 }[signalStrength(a.signal)] -
          { Strong: 0, Medium: 1, Weak: 2 }[signalStrength(b.signal)]
      : a.domain.localeCompare(b.domain);
  });
}
