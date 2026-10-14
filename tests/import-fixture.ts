import { ImportResult, Signal } from '../lib/import/models';
const date = '2026-09-08';
export const resultFor = (
  domain = 'acme.test',
  signal: Signal = 'ACCOUNT_RECOVERY',
): ImportResult => ({
  candidates: [
    { domain, signal, signals: [signal], classifierVersion: 2, messageCount: 1, importedAt: date },
  ],
  summary: { importedAt: date, messages: 1, excluded: 0, malformed: 0, candidates: 1, bytes: 200 },
});
