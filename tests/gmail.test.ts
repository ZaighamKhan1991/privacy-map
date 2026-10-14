import { afterEach, expect, it, vi } from 'vitest';
import { GMAIL_API, readGmail } from '../lib/gmail/api';
import { importedEvidence, observationLabel } from '../lib/import/workspace';
import { initialState, workspaceReducer } from '../lib/domain/workspace';
import { savedRecord, SavedSchema } from '../lib/storage/adapter';
import { ImportResultSchema } from '../lib/import/models';
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });
const metadata = (id: string, domain = 'acme.test', subject = 'Password reset RAW_SUBJECT') => ({
  id,
  payload: {
    headers: [
      { name: 'From', value: `RAW_ADDRESS@${domain}` },
      { name: 'Subject', value: subject },
    ],
  },
});
const options = { mailbox: 'INBOX' as const, limit: 100 as const };
const read = () => readGmail('PRIVATE_TOKEN', options, new AbortController().signal);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('reads only requested headers, paginates, deduplicates IDs/domains, and retains provenance without raw content', async () => {
  const fetcher = vi.fn(async (input: URL, init: RequestInit) => {
    const url = new URL(input);
    expect(url.origin + url.pathname.split('/messages')[0] + '/messages').toBe(GMAIL_API);
    expect(url.href).not.toContain('PRIVATE_TOKEN');
    expect(init).toMatchObject({
      method: 'GET',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      headers: { Authorization: 'Bearer PRIVATE_TOKEN' },
    });
    expect(init.body).toBeUndefined();
    expect(url.searchParams.has('q')).toBe(false);
    if (url.pathname.endsWith('/messages')) {
      expect(url.searchParams.get('labelIds')).toBe('INBOX');
      expect(url.searchParams.get('includeSpamTrash')).toBe('false');
      expect(url.searchParams.get('fields')).toBe('messages(id),nextPageToken');
      return url.searchParams.has('pageToken')
        ? json({ messages: [{ id: 'one' }, { id: 'three' }] })
        : json({ messages: [{ id: 'one' }, { id: 'two' }], nextPageToken: 'opaque_PAGE_TOKEN' });
    }
    expect(url.searchParams.get('format')).toBe('metadata');
    expect(url.searchParams.getAll('metadataHeaders')).toEqual(['From', 'Subject']);
    expect(url.searchParams.get('fields')).toBe('id,payload(headers(name,value))');
    const id = url.pathname.split('/').at(-1)!;
    return json(
      metadata(
        id,
        id === 'three' ? 'mail.bbc.co.uk' : 'acme.test',
        id === 'one' ? 'newsletter' : '[RAW_SUBJECT] password reset',
      ),
    );
  });
  vi.stubGlobal('fetch', fetcher);
  const result = await read();
  expect(fetcher).toHaveBeenCalledTimes(5);
  expect(result.candidates).toMatchObject([
    {
      domain: 'acme.test',
      signal: 'ACCOUNT_RECOVERY',
      signals: ['ACCOUNT_RECOVERY', 'BULK'],
      messageCount: 2,
      origin: { kind: 'GMAIL', ...options },
    },
    { domain: 'bbc.co.uk', messageCount: 1 },
  ]);
  expect(result.summary).toMatchObject({
    messages: 3,
    bytes: 0,
    limited: false,
    origin: { kind: 'GMAIL', ...options },
  });
  for (const secret of [
    'PRIVATE_TOKEN',
    'RAW_ADDRESS',
    'RAW_SUBJECT',
    'opaque_PAGE_TOKEN',
    '"one"',
    '"two"',
  ])
    expect(JSON.stringify(result)).not.toContain(secret);
});

it('bounds reads at the chosen limit, excludes spam/trash, and reports unread mail without claiming completeness', async () => {
  let lists = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: URL) => {
      const url = new URL(input);
      if (url.pathname.endsWith('/messages')) {
        lists++;
        expect(url.searchParams.has('labelIds')).toBe(false);
        return json({
          messages: Array.from({ length: 100 }, (_, i) => ({ id: `msg${i}` })),
          nextPageToken: 'more',
        });
      }
      return json(metadata(url.pathname.split('/').at(-1)!));
    }),
  );
  const result = await readGmail(
    'token',
    { mailbox: 'ALL_MAIL', limit: 100 },
    new AbortController().signal,
  );
  expect(lists).toBe(1);
  expect(result.summary).toMatchObject({ messages: 100, limited: true });
  expect(result.candidates[0]?.messageCount).toBe(100);
});

it('handles excluded and malformed senders without inventing company suggestions', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: URL) => {
      const id = new URL(input).pathname.split('/').at(-1)!;
      if (id === 'messages')
        return json({ messages: ['excluded', 'malformed', 'repeated'].map((id) => ({ id })) });
      const data = metadata(id, id === 'excluded' ? 'sub.sendgrid.net' : 'bad');
      if (id === 'repeated')
        data.payload.headers.push({ name: 'From', value: 'someone@other.test' });
      return json(data);
    }),
  );
  expect((await read()).summary).toMatchObject({ candidates: 0, excluded: 1, malformed: 2 });
});

it.each([401, 403, 429, 500])(
  'sanitizes Google failures (%s) and returns no partial results',
  async (status) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json({ error: { message: 'SECRET_GOOGLE_RESPONSE' } }, status)),
    );
    await expect(read()).rejects.not.toThrow('SECRET_GOOGLE_RESPONSE');
  },
);

it('rejects unexpected payload fields, mismatched message IDs, and oversized responses', async () => {
  for (const data of [
    { ...metadata('one'), snippet: 'PRIVATE_BODY' },
    metadata('wrong'),
    'PRIVATE_BODY'.repeat(20000),
  ]) {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: URL) =>
        new URL(url).pathname.endsWith('/messages')
          ? json({ messages: [{ id: 'one' }] })
          : json(data),
      ),
    );
    await expect(read()).rejects.toThrow(/unsupported|more metadata/);
  }
});

it('fails boundedly on repeated page tokens and cancels outstanding requests', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => json({ messages: [], nextPageToken: 'same' })),
  );
  await expect(read()).rejects.toThrow('pagination');
  const controller = new AbortController();
  let aborted = false;
  vi.stubGlobal(
    'fetch',
    vi.fn(
      (_url: URL, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal!.addEventListener('abort', () => {
            aborted = true;
            reject(new Error('private network error'));
          });
        }),
    ),
  );
  const pending = readGmail('token', options, controller.signal);
  controller.abort();
  await expect(pending).rejects.toThrow();
  expect(aborted).toBe(true);
});

it('keeps confirmations explicit and preserves Gmail provenance through separately opted-in storage', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: URL) =>
      new URL(url).pathname.endsWith('/messages')
        ? json({ messages: [{ id: 'one' }] })
        : json(metadata('one')),
    ),
  );
  const result = await read();
  expect(
    ImportResultSchema.safeParse({
      ...result,
      candidates: result.candidates.map((c) => ({ ...c, origin: undefined })),
    }).success,
  ).toBe(false);
  let state = workspaceReducer(initialState(), { type: 'IMPORT_RESULT', mode: 'personal', result });
  expect(state.personal.companyIds).toEqual([]);
  state = workspaceReducer(state, {
    type: 'IMPORT_CONFIRM',
    mode: 'personal',
    domain: 'acme.test',
  });
  expect(savedRecord(state.personal, false).companyIds).toEqual([]);
  const saved = savedRecord(state.personal, true);
  expect(SavedSchema.safeParse(saved).success).toBe(true);
  const candidate = Object.values(saved.imports!.confirmed)[0]!;
  expect(candidate.origin).toEqual({ kind: 'GMAIL', ...options });
  const source = importedEvidence(state.personal.companyIds[0]!, candidate);
  expect(observationLabel(source)).toBe('Found through your Gmail connection');
  expect(source.claim).toContain('returned by Gmail');
  expect(source.claim).not.toContain('mail export');
  expect(source).toMatchObject({
    observationMethod: 'GMAIL_API',
    excerpt: null,
    url: null,
    reviewedAt: null,
    publishedAt: null,
  });
  for (const secret of ['PRIVATE_TOKEN', 'RAW_SUBJECT', 'RAW_ADDRESS'])
    expect(JSON.stringify(saved)).not.toContain(secret);
  expect(saved.imports).toMatchObject({ pending: [], summary: null });
  // Old v2 records without an origin are still valid, with no silent reassignment to Gmail.
  expect(
    SavedSchema.safeParse({
      version: 2,
      remember: true,
      rememberImports: false,
      companyIds: ['gmail'],
      progress: {},
    }).success,
  ).toBe(true);
});
