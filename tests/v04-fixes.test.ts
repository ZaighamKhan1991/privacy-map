import { afterEach, expect, it, vi } from 'vitest';
import { registrableDomain } from '../lib/data/senders';
import { parseMbox, senderDomain } from '../lib/import/mbox';
import { adoptSaved, PersonalWorkspaceSchema } from '../lib/import/workspace';
import { initialState, workspaceReducer } from '../lib/domain/workspace';
import { savedRecord } from '../lib/storage/adapter';
import { readGmail } from '../lib/gmail/api';
import { resultFor } from './import-fixture';

afterEach(() => vi.unstubAllGlobals());
it('keeps companies distinct across common unlisted multi-part suffixes', () => {
  for (const suffix of [
    'co.za',
    'com.sg',
    'com.hk',
    'co.id',
    'com.mx',
    'com.tr',
    'com.cn',
    'co.kr',
    'org.za',
  ]) {
    expect(registrableDomain(`mail.retailer.${suffix}`)).toBe(`retailer.${suffix}`);
    expect(registrableDomain(`bank.${suffix}`)).toBe(`bank.${suffix}`);
  }
  for (const suffix of ['com', 'test', 'example', 'co.uk', 'com.au', 'co.in'])
    expect(registrableDomain(`mail.acme.${suffix}`)).toBe(`acme.${suffix}`);
});
it('accepts address display names but keeps multiple mailbox input ambiguous', () => {
  expect(senderDomain('"billing@acme.example" <billing@acme.example>')).toBe('acme.example');
  expect(senderDomain('"Billing, Support" <billing@acme.example>')).toBe('acme.example');
  expect(senderDomain('first@other.example, Second <second@acme.example>')).toBeNull();
  expect(senderDomain('<first@other.example>, <second@acme.example>')).toBeNull();
});
it('ignores unfamiliar valid header names and unparseable auxiliary lines', async () => {
  const text =
    'From export@example.test Tue Sep  8 12:00:00 2026\nFrom: billing@acme.example\nX_Tag.+: value\nUnparseable auxiliary line\nSubject: Receipt\n\nBody\n';
  const result = await parseMbox(new Blob([text]).stream(), { importedAt: '2026-09-09' });
  expect(result.summary.malformed).toBe(0);
  expect(result.candidates[0]?.domain).toBe('acme.example');
});
it('promotes another tab’s saved manual selection without later dropping it from storage', () => {
  let state = workspaceReducer(initialState(), {
    type: 'IMPORT_RESULT',
    mode: 'personal',
    result: resultFor('spotify.com'),
  });
  state = workspaceReducer(state, {
    type: 'IMPORT_CONFIRM',
    mode: 'personal',
    domain: 'spotify.com',
  });
  const adopted = adoptSaved(state.personal, { companyIds: ['spotify'], progress: {} }, false);
  expect(PersonalWorkspaceSchema.safeParse(adopted).success).toBe(true);
  expect(adopted.imports?.confirmed.spotify).toBeTruthy();
  expect(adopted.imports?.importedOnlyIds).not.toContain('spotify');
  expect(savedRecord(adopted, false).companyIds).toEqual(['spotify']);
});
it('returns a clearly limited read at the page cap rather than discarding it', async () => {
  let pages = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: URL) => {
      const url = new URL(input);
      const id = url.pathname.split('/').at(-1)!;
      return new Response(
        JSON.stringify(
          id === 'messages'
            ? { messages: [{ id: `message${++pages}` }], nextPageToken: `page${pages}` }
            : {
                id,
                payload: {
                  headers: [
                    { name: 'From', value: 'service@acme.example' },
                    { name: 'Subject', value: 'Receipt' },
                  ],
                },
              },
        ),
      );
    }),
  );
  const result = await readGmail(
    'synthetic-token',
    { mailbox: 'INBOX', limit: 100 },
    new AbortController().signal,
  );
  expect(pages).toBe(20);
  expect(result.summary).toMatchObject({ messages: 20, limited: true });
});
