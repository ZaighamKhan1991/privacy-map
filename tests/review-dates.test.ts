import { expect, it } from 'vitest';
import { parseMbox } from '../lib/import/mbox';
import { ImportResultSchema } from '../lib/import/models';
import { initialState, workspaceReducer } from '../lib/domain/workspace';
import { savedRecord } from '../lib/storage/adapter';
import { sortReview } from '../lib/presentation/import-review';
import { resultFor } from './import-fixture';
const message = (domain: string, month: string, year: number, subject = 'Noticias de la semana') =>
  `From private@example.test Tue ${month}  8 12:00:00 ${year}\nFrom: private@${domain}\nSubject: ${subject}\n\nPrivate body\n`;
const parse = (text: string) =>
  parseMbox(
    new ReadableStream<Uint8Array>({
      start(c) {
        for (let i = 0; i < text.length; i += 17)
          c.enqueue(new TextEncoder().encode(text.slice(i, i + 17)));
        c.close();
      },
    }),
    { importedAt: '2026-09-27' },
  );

it('joins min/max months from accepted file messages, independent of strongest signal and message order', async () => {
  const result = await parse(
    message('a.example', 'Sep', 2024) +
      message('b.example', 'Jan', 2018, 'Your order has shipped') +
      message('a.example', 'Jan', 2019) +
      message('a.example', 'Feb', 2026) +
      message('gmail.com', 'Jan', 2001),
  );
  expect(result.monthRanges).toEqual({
    'a.example': { firstMonth: '2019-01', lastMonth: '2026-02' },
    'b.example': { firstMonth: '2018-01', lastMonth: '2018-01' },
  });
  expect(result.candidates.find((c) => c.domain === 'a.example')!.signal).toBe('BULK');
  expect(
    sortReview(result.candidates, result.monthRanges!, 'Newest envelope month').map(
      (c) => c.domain,
    ),
  ).toEqual(['a.example', 'b.example']);
  expect(
    sortReview(result.candidates, result.monthRanges!, 'Oldest envelope month').map(
      (c) => c.domain,
    ),
  ).toEqual(['b.example', 'a.example']);
  expect(
    sortReview(
      [...result.candidates, ...resultFor('unknown.example').candidates],
      result.monthRanges!,
      'Newest envelope month',
    ).at(-1)!.domain,
  ).toBe('unknown.example');
  let state = workspaceReducer(initialState(), { type: 'IMPORT_RESULT', mode: 'personal', result });
  expect(state.importMonthRanges).toEqual(result.monthRanges);
  const before = JSON.stringify(savedRecord(state.personal, true, true, true));
  expect(before).not.toMatch(/firstMonth|lastMonth|monthRanges|2019-01|2026-02|2018-01/);
  const stale = { ...result.candidates[0]!, messageCount: 999 };
  expect(
    workspaceReducer(state, {
      type: 'IMPORT_CONFIRM_BATCH',
      mode: 'personal',
      candidates: [stale],
    }),
  ).toBe(state);
  state = workspaceReducer(state, {
    type: 'IMPORT_CONFIRM_BATCH',
    mode: 'personal',
    candidates: result.candidates,
  });
  expect(state.importMonthRanges).toEqual({});
  const json = JSON.stringify(savedRecord(state.personal, true, true, true));
  expect(json).not.toMatch(
    /firstMonth|lastMonth|monthRanges|2019-01|2026-02|2018-01|Private body|Noticias/,
  );
  expect(JSON.parse(json).imports.confirmed).toBeTruthy();
});

it('prunes session ranges on rejection, new reads, forget, restore and clear', async () => {
  const result = await parse(message('a.example', 'Sep', 2024) + message('b.example', 'Jan', 2018));
  const state = workspaceReducer(initialState(), {
    type: 'IMPORT_RESULT',
    mode: 'personal',
    result,
  });
  expect(
    Object.keys(
      workspaceReducer(state, { type: 'IMPORT_REJECT', mode: 'personal', domain: 'a.example' })
        .importMonthRanges,
    ),
  ).toEqual(['b.example']);
  expect(
    workspaceReducer(state, { type: 'IMPORT_RESULT', mode: 'personal', result: resultFor() })
      .importMonthRanges,
  ).toEqual({});
  expect(
    workspaceReducer(state, { type: 'IMPORT_FORGET', mode: 'personal' }).importMonthRanges,
  ).toEqual({});
  expect(
    workspaceReducer(state, { type: 'RESTORE', workspace: state.personal }).importMonthRanges,
  ).toEqual({});
  expect(workspaceReducer(state, { type: 'CLEAR' }).importMonthRanges).toEqual({});
});

it('rejects malformed, unrelated and non-file month ranges without changing candidates or saved schemas', () => {
  const result = resultFor();
  for (const range of [
    { firstMonth: '2026-13', lastMonth: '2026-13' },
    { firstMonth: '2026-02', lastMonth: '2020-01' },
    { firstMonth: '2026-01', lastMonth: '2026-01', rawDate: 'secret' },
  ])
    expect(
      ImportResultSchema.safeParse({ ...result, monthRanges: { 'acme.test': range } }).success,
    ).toBe(false);
  expect(
    ImportResultSchema.safeParse({
      ...result,
      monthRanges: { 'elsewhere.test': { firstMonth: '2020-01', lastMonth: '2020-01' } },
    }).success,
  ).toBe(false);
  const origin = { kind: 'GMAIL' as const, mailbox: 'INBOX' as const, limit: 100 };
  const gmail = {
    candidates: result.candidates.map((c) => ({ ...c, origin })),
    summary: { ...result.summary, origin, bytes: 0, limited: false },
  };
  expect(ImportResultSchema.safeParse(gmail).success).toBe(true);
  expect(ImportResultSchema.safeParse({ ...gmail, monthRanges: {} }).success).toBe(false);
});
