import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { classifySubject } from '../lib/import/mbox';
import {
  admitAnchor,
  classifySubjectTraced,
  EVENT_ROWS,
  LIST_MAIL,
  PROMO,
  REST_RULES,
  normalizeSubject,
} from '../lib/import/subject-signal';
import { inferHoldings } from '../lib/domain/holdings';
import { signalRank, Signal } from '../lib/import/models';
import { subjects, reportedMarketing } from './fixtures/authored';
import { regression } from './fixtures/regression';
import { authoredEvents, eventSurfaces, shapeInventory } from './fixtures/event-surfaces';
import { heldout } from './fixtures/heldout';
import lock from './fixtures/heldout.lock.json';
import { classifySubject as before } from './fixtures/classifier-v1';

const emailOnly = [
  { holding: 'EMAIL', confidence: 'LIKELY', basis: 'They sent mail to your address.' },
];
const separators = [
  ' — ',
  ' – ',
  ' | ',
  ' • ',
  '; ',
  ' - ',
  '! ',
  '? ',
  '. ',
  ', plus ',
  ', and enjoy ',
];
const prose = [
  'a story about changing habits',
  'our editorial perspective',
  'an essay on everyday life',
  'what we learned this week',
  'some thoughts from the archive',
  'a conversation with our readers',
  'we are discussing the wording',
  'this phrase appears in a novel',
  'a reflection on ordinary language',
  'our research continues',
];
const prefixes = [
  'Rethinking ',
  'How to understand ',
  'Why people say ',
  'A story about ',
  'Our discussion of ',
  'An essay on ',
  'The meaning of ',
  'Coming soon: ',
  'Opinion: ',
  'This week: ',
];
const remainders = [
  'for our free catalog',
  'for reading this',
  'for the beta program',
  'tips',
  'for our community',
  'for this conversation',
  'about everyday language',
  'in a fictional story',
  'to a better future',
  'for joining our discussion',
  'for an upcoming event',
  'for everyone reading',
  'as a metaphor',
  'according to our editor',
  'with thoughts to consider',
];
const positives = [
  ...subjects.filter((s) => s.kind === 'positive').map((s) => s.subject),
  ...authoredEvents.map((s) => s.subject),
];
const negatives = [
  ...subjects.filter((s) => s.expected === 'BULK').map((s) => s.subject),
  ...regression.filter((s) => s.expected === 'BULK').map((s) => s.subject),
];
const tierNegatives = [...negatives, ...authoredEvents.map((s) => `${s.subject} — ${prose[0]}`)];
function anchors(subject: string) {
  return normalizeSubject(subject)
    .split(/\s+[—–-]\s+|[|•;!?]|:\s*/)
    .flatMap((part) => admitAnchor(part.trim()));
}
export function corpusMetrics(
  corpus: { subject: string; expected: Signal }[],
  classify: (s: string) => Signal,
) {
  return Object.fromEntries(
    (
      ['ACCOUNT_RECOVERY', 'POLICY_NOTICE', 'SHIPPING', 'TRANSACTION', 'SIGNUP', 'BULK'] as Signal[]
    ).map((signal) => {
      const tp = corpus.filter(
        (s) => s.expected === signal && classify(s.subject) === signal,
      ).length;
      const fp = corpus.filter(
        (s) => s.expected !== signal && classify(s.subject) === signal,
      ).length;
      const fn = corpus.filter(
        (s) => s.expected === signal && classify(s.subject) !== signal,
      ).length;
      return [
        signal,
        {
          tp,
          fp,
          fn,
          precision: tp + fp ? tp / (tp + fp) : null,
          recall: tp + fn ? tp / (tp + fn) : null,
        },
      ];
    }),
  );
}

describe('anchored clause grammar, measured through rendered holdings', () => {
  it.each(reportedMarketing)(
    'keeps the original marketing regression email-only: %s',
    (subject) => {
      expect(inferHoldings([classifySubject(subject)])).toEqual(emailOnly);
    },
  );
  it.each(regression)('preserves append-only $id: $subject', ({ subject, expected }) => {
    expect(classifySubject(subject)).toBe(expected);
    if (expected === 'BULK') expect(inferHoldings([classifySubject(subject)])).toEqual(emailOnly);
  });
  it('preserves historical adversarials with the explicit FN105 list-mail relabel', () => {
    for (const s of subjects.filter((s) => s.kind === 'adversarial'))
      expect(classifySubject(s.subject), s.subject).toBe(s.expected);
  });
  it('exercises deep negatives without relying on promotional vocabulary', () => {
    const tiers = [0, 0, 0];
    const tier2 = tierNegatives.filter((subject) => {
      const cores = anchors(subject);
      const tier = cores.some((core) => core.admitted) ? 2 : cores.length ? 1 : 0;
      tiers[tier]!++;
      expect(inferHoldings([classifySubject(subject)]), subject).toEqual(emailOnly);
      return tier === 2;
    });
    const unmarked = tier2.filter((subject) => !PROMO.test(subject) && !LIST_MAIL.test(subject));
    console.info('Negative tiers', {
      tier0: tiers[0],
      tier1: tiers[1],
      tier2: tiers[2],
      tier2WithoutMarkers: unmarked.length,
    });
    expect(tier2.length).toBeGreaterThanOrEqual(25);
    expect(unmarked.length).toBeGreaterThanOrEqual(25);
  });
  it('generates separator/prose, colon, prefix and harmless-sibling families with a one-directional oracle', () => {
    let cases = 0;
    for (const positive of positives) {
      const original = classifySubject(positive);
      for (const separator of separators) {
        for (const tail of prose) {
          const subject = positive + separator + tail;
          expect(inferHoldings([classifySubject(subject)]), subject).toEqual(emailOnly);
          cases++;
        }
        for (const tail of [
          'save 20% off',
          'free tote',
          'Northwind Coffee',
          'CedarFable Support',
        ]) {
          expect([original, 'BULK'], positive + separator + tail).toContain(
            classifySubject(positive + separator + tail),
          );
          cases++;
        }
      }
      for (const tail of prose) {
        expect(inferHoldings([classifySubject(`${positive}: ${tail}`)])).toEqual(emailOnly);
        cases++;
      }
      for (const prefix of prefixes) {
        expect(inferHoldings([classifySubject(prefix + positive)]), prefix + positive).toEqual(
          emailOnly,
        );
        cases++;
      }
    }
    console.info('Generated matrix', { cases, failures: 0 });
    expect(cases).toBeGreaterThan(4500);
  });
  it('generates in-clause unclosed remainders independently of the rule table', () => {
    let cases = 0;
    for (const positive of positives)
      for (const rest of remainders) {
        expect(
          inferHoldings([classifySubject(`${positive} ${rest}`)]),
          `${positive} ${rest}`,
        ).toEqual(emailOnly);
        cases++;
      }
    console.info('Generated remainder family', { cases, failures: 0 });
  });
  it('preserves conservative metamorphic invariants for non-event prose', () => {
    for (const positive of positives) {
      const original = classifySubject(positive);
      for (const prefix of prefixes)
        expect(signalRank[classifySubject(prefix + positive)]).toBeGreaterThanOrEqual(
          signalRank[original],
        );
      for (const tail of prose) {
        const dashed = classifySubject(`${positive} - ${tail}`);
        expect(classifySubject(`${positive} | ${tail}`)).toBe(dashed);
        expect(classifySubject(`${positive}: ${tail}`)).toBe(dashed);
      }
    }
    for (const [stem, qualified] of [
      ['Your delivery', 'Your delivery is scheduled'],
      ['Receipt', 'Receipt #AX382'],
      ['Invoice', 'Invoice is ready'],
      ['Out for delivery', 'Out for delivery tomorrow'],
    ])
      expect(signalRank[classifySubject(stem!)]).toBeGreaterThanOrEqual(
        signalRank[classifySubject(qualified!)],
      );
  });
  it('has bounded remainder rules and three independently identifiable surfaces per event row', () => {
    for (const pattern of Object.values(REST_RULES))
      expect(pattern.source).not.toMatch(/\[a-z\](?:\+|\*)/i);
    const patternTokens = new Set(
      EVENT_ROWS.flatMap((r) => r.pattern.source.toLowerCase().match(/[a-z]{3,}/g) ?? []),
    );
    for (const row of EVENT_ROWS) {
      expect(new Set(eventSurfaces[row.id]).size).toBeGreaterThanOrEqual(3);
      for (const subject of eventSurfaces[row.id]!) {
        const decorated = `CedarFable: ${subject}`;
        expect(
          (decorated.toLowerCase().match(/[a-z]{3,}/g) ?? []).some(
            (token) => !patternTokens.has(token),
          ),
        ).toBe(true);
        expect(classifySubjectTraced(decorated), decorated).toMatchObject({
          signal: row.signal,
          pattern: row.id,
        });
        const admitted = anchors(decorated).filter(
          (a) => a.admitted || (a.needsMore && decorated.includes(':')),
        );
        expect(new Set(admitted.map((a) => a.pattern)), decorated).toEqual(new Set([row.id]));
      }
    }
    for (const [shape, values] of Object.entries(shapeInventory)) {
      expect(values.length, shape).toBeGreaterThanOrEqual(shape === 'brandInsertion' ? 1 : 2);
      for (const subject of values) expect(classifySubject(subject), shape).not.toBe('BULK');
    }
  });
  it('is bounded, deterministic and independent of evaluation order', () => {
    const corpus = [...positives, ...negatives];
    const expected = corpus.map(classifySubject);
    expect([...corpus].reverse().map(classifySubject).reverse()).toEqual(expected);
    expect(corpus.map(classifySubject)).toEqual(expected);
    const start = performance.now();
    for (let i = 0; i < 20_000; i++) classifySubject(corpus[i % corpus.length]!);
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(2000);
    const long = `Invoice ${'9'.repeat(16 * 1024)}`;
    classifySubject(long);
    const durations = Array.from({ length: 10 }, () => {
      const t = performance.now();
      expect(classifySubject(long)).toBe('BULK');
      return performance.now() - t;
    });
    // Median avoids attributing an unrelated scheduler/GC pause to a bounded call.
    const median = durations.sort((a, b) => a - b)[5]!;
    console.info('Classification budget', {
      twentyThousandMs: elapsed,
      sixteenKiBMedianMs: median,
    });
    expect(median).toBeLessThan(1);
  });
  it('keeps locked held-out entries unchanged and reports misses without tuning', () => {
    const entries = lock.entries;
    expect(heldout.length).toBeGreaterThanOrEqual(entries.length);
    for (const entry of entries) {
      const item = heldout.find((s) => s.id === entry.id);
      expect(item).toBeDefined();
      expect(createHash('sha256').update(JSON.stringify(item)).digest('hex')).toBe(entry.sha256);
    }
    const ledger = JSON.parse(
      readFileSync(new URL('./fixtures/regression.lock.json', import.meta.url), 'utf8'),
    ) as { id: string; sha256: string }[];
    for (const item of ledger)
      expect(
        createHash('sha256')
          .update(JSON.stringify(regression.find((r) => r.id === item.id)))
          .digest('hex'),
      ).toBe(item.sha256);
    console.info('Held-out before', JSON.stringify(corpusMetrics(heldout, before)));
    console.info('Held-out after', JSON.stringify(corpusMetrics(heldout, classifySubject)));
    expect(corpusMetrics(heldout, classifySubject)).toEqual(lock.introduction.measurements.after);
    console.info('Authored before', JSON.stringify(corpusMetrics(subjects, before)));
    console.info('Authored after', JSON.stringify(corpusMetrics(subjects, classifySubject)));
    console.info(
      'Held-out misses',
      JSON.stringify(
        heldout
          .filter((s) => classifySubject(s.subject) !== s.expected)
          .map((s) => ({
            id: s.id,
            expected: s.expected,
            trace: classifySubjectTraced(s.subject),
          })),
      ),
    );
    const falseHoldings = heldout.filter(
      (s) => s.expected === 'BULK' && classifySubject(s.subject) !== 'BULK',
    );
    expect(falseHoldings).toEqual([]);
  });
});
