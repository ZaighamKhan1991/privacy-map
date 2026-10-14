import { expect, it } from 'vitest';
import { inferHoldings, holdingGroup } from '../lib/domain/holdings';
import { CandidateSchema, canonicalSignals, Signal, SignalSchema } from '../lib/import/models';
import { classifySubject, parseMbox } from '../lib/import/mbox';
import { resultFor } from './import-fixture';

const expected: Record<Signal, Record<string, string>> = {
  CREDENTIAL_SAVED: { ACCOUNT: 'LIKELY' },
  ACCOUNT_RECOVERY: { EMAIL: 'LIKELY', ACCOUNT: 'LIKELY' },
  POLICY_NOTICE: { EMAIL: 'LIKELY', ACCOUNT: 'POSSIBLE' },
  SHIPPING: { EMAIL: 'LIKELY', POSTAL_ADDRESS: 'LIKELY' },
  TRANSACTION: { EMAIL: 'LIKELY', BILLING: 'LIKELY' },
  SIGNUP: { EMAIL: 'LIKELY', ACCOUNT: 'POSSIBLE' },
  BULK: { EMAIL: 'LIKELY' },
};
it.each(SignalSchema.options)('%s produces only the specified inferences', (signal) => {
  const result = inferHoldings([signal]);
  expect(Object.fromEntries(result.map((r) => [r.holding, r.confidence]))).toEqual(
    expected[signal],
  );
  expect(result.every((r) => r.basis.length > 10)).toBe(true);
});
const pairs = SignalSchema.options.flatMap((a, i) =>
  SignalSchema.options.slice(i + 1).map((b) => [a, b] as const),
);
it.each(pairs)('combines %s and %s deterministically without lowering confidence', (a, b) => {
  const combined = { ...expected[a] };
  for (const [holding, confidence] of Object.entries(expected[b]))
    if (combined[holding] !== 'LIKELY') combined[holding] = confidence;
  const result = inferHoldings([a, b]);
  expect(Object.fromEntries(result.map((r) => [r.holding, r.confidence]))).toEqual(combined);
  expect(result).toEqual(inferHoldings([b, a, b]));
});
it('never infers a postal address from a receipt or an account from bulk mail', () => {
  expect(inferHoldings(['TRANSACTION']).some((i) => i.holding === 'POSTAL_ADDRESS')).toBe(false);
  expect(inferHoldings(['BULK']).map((i) => i.holding)).toEqual(['EMAIL']);
  expect(inferHoldings([])).toEqual([]);
  expect(holdingGroup()).toBe('UNKNOWN');
  expect(holdingGroup(['SHIPPING', 'TRANSACTION'])).toBe('POSTAL_ADDRESS');
});
it('accepts legacy records using only their known signal and rejects inconsistent new unions', () => {
  const { signals: _signals, ...old } = resultFor().candidates[0]!;
  expect(CandidateSchema.parse(old).signals).toEqual(['ACCOUNT_RECOVERY']);
  for (const signals of [
    [],
    ['BULK', 'ACCOUNT_RECOVERY'],
    ['ACCOUNT_RECOVERY', 'ACCOUNT_RECOVERY'],
    ['UNSUPPORTED'],
    ['SIGNUP'],
  ])
    expect(CandidateSchema.safeParse({ ...old, signals }).success).toBe(false);
});
it('retains the union across messages without keeping the subject and recognizes shipping first', async () => {
  for (const subject of [
    'Your order HAS SHIPPED',
    'Your parcel is out for delivery',
    'Your delivery is scheduled',
    'Your tracking number: FN123',
    'Your order is on its way',
  ])
    expect(classifySubject(subject)).toBe('SHIPPING');
  expect(classifySubject('Your delivery')).toBe('BULK');
  expect(classifySubject('Your receipt')).toBe('BULK');
  const text = [
    'Your order has shipped',
    'Your receipt #AX382',
    'Password reset',
    'Welcome to FableNest',
    'Privacy policy update',
    'Newsletter',
  ]
    .map(
      (subject) =>
        `From export@example.test Tue Sep  8 12:00:00 2026\nFrom: sender@acme.example\nSubject: ${subject}\n\nPrivate body\n`,
    )
    .join('');
  const result = await parseMbox(new Blob([text]).stream(), { importedAt: '2026-09-09' });
  expect(result.candidates[0]?.signals).toEqual(
    canonicalSignals([...SignalSchema.exclude(['CREDENTIAL_SAVED']).options]),
  );
  expect(result.candidates[0]?.signal).toBe('ACCOUNT_RECOVERY');
  expect(JSON.stringify(result)).not.toMatch(/sender@|Private body|Your order/);
});
