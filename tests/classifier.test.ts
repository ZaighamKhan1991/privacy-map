import { describe, expect, it } from 'vitest';
import { classifySubject } from '../lib/import/mbox';
import { inferHoldings } from '../lib/domain/holdings';
import { reportedMarketing, subjects } from './fixtures/subjects';

describe('precision over recall for synthetic mail subjects', () => {
  it.each(reportedMarketing)(
    'does not infer billing, postal or account holdings from marketing: %s',
    (subject) => {
      const signal = classifySubject(subject);
      expect(signal).toBe('BULK');
      expect(
        inferHoldings([signal]).map(({ holding, confidence }) => ({ holding, confidence })),
      ).toEqual([{ holding: 'EMAIL', confidence: 'LIKELY' }]);
    },
  );
  it.each(subjects.filter((s) => s.kind === 'adversarial'))(
    'retains a real event despite separate promotion: $subject',
    ({ subject, expected }) => {
      expect(classifySubject(subject)).toBe(expected);
    },
  );
  it('meets the labeled corpus size, precision and recall gates', () => {
    const positives = subjects.filter((s) => s.kind === 'positive');
    const marketing = subjects.filter((s) => s.kind === 'marketing');
    expect(positives.length).toBeGreaterThanOrEqual(25);
    expect(marketing.length).toBeGreaterThanOrEqual(30);
    expect(subjects.filter((s) => s.kind === 'adversarial').length).toBeGreaterThanOrEqual(5);
    const falsePositives = marketing.filter((s) => classifySubject(s.subject) !== 'BULK');
    expect(falsePositives).toEqual([]);
    expect(
      positives.filter((s) => classifySubject(s.subject) === s.expected).length / positives.length,
    ).toBeGreaterThanOrEqual(0.8);
  });
});
