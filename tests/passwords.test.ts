import { expect, it } from 'vitest';
import { parsePasswordCsv } from '../lib/import/passwords';
import { CandidateSchema, ImportResultSchema } from '../lib/import/models';
import { initialState, workspaceReducer } from '../lib/domain/workspace';
import { savedRecord, SavedSchema } from '../lib/storage/adapter';
import { adoptSaved, importedEvidence, PersonalWorkspaceSchema } from '../lib/import/workspace';
import { inferHoldings } from '../lib/domain/holdings';
import { validateDataset } from '../lib/domain/models';
import { catalog } from '../lib/data/catalog';
import { requestId } from '../lib/domain/requests';
const date = '2026-09-13';
const parse = (csv: string) => parsePasswordCsv(new Blob([csv]).stream(), { importedAt: date });
const csv =
  'name,url,username,password,notes\nPrivate,https://account.acme.test/path?private=URL_SECRET,USER_SECRET,PASS_SECRET,NOTE_SECRET\n';

it.each([
  [
    'Chrome',
    'name,url,username,password,note\nx,https://acme.test,USER_SECRET,PASS_SECRET,NOTE_SECRET',
  ],
  [
    'Firefox',
    '"url","username","password","httpRealm","formActionOrigin","guid","timeCreated"\n"https://acme.test","USER_SECRET","PASS_SECRET","","https://ignored.test","PRIVATE_GUID","1"',
  ],
  [
    '1Password',
    'Title,Website,Username,Password,Notes,OTPAuth\nx,https://acme.test,USER_SECRET,PASS_SECRET,NOTE_SECRET,OTP_SECRET',
  ],
  [
    'Bitwarden',
    'folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp\nx,0,login,x,NOTE_SECRET,x,0,https://acme.test,USER_SECRET,PASS_SECRET,OTP_SECRET',
  ],
])(
  'reads the URL header in the %s shape, with no credential values in results',
  async (_name, text) => {
    const result = await parse(text);
    expect(result.candidates).toMatchObject([
      {
        domain: 'acme.test',
        signal: 'CREDENTIAL_SAVED',
        signals: ['CREDENTIAL_SAVED'],
        origin: { kind: 'PASSWORD_MANAGER' },
      },
    ]);
    expect(result.summary.messages).toBe(1);
    expect(JSON.stringify(result)).not.toMatch(
      /USER_SECRET|PASS_SECRET|NOTE_SECRET|OTP_SECRET|PRIVATE_GUID|ignored/,
    );
  },
);

it('handles UTF-8 BOM, quoted delimiters/newlines and escaped quotes across one-byte chunks without selecting secret columns', async () => {
  const text =
    '\uFEFF"password","url","username"\r\n"secret,\r\n""https://ignored.test""", "https://acme.test",USER_SECRET';
  // Spaces before a quoted field are ambiguous CSV and fail closed.
  await expect(parse(text)).rejects.toThrow('malformed');
  const bytes = new TextEncoder().encode(text.replace(', "', ',"'));
  let offset = 0;
  const result = await parsePasswordCsv(
    new ReadableStream({
      pull(c) {
        if (offset === bytes.length) c.close();
        else c.enqueue(bytes.slice(offset, ++offset));
      },
    }),
    { importedAt: date },
  );
  expect(result.candidates.map((c) => c.domain)).toEqual(['acme.test']);
  expect(JSON.stringify(result)).not.toMatch(/secret|USER_SECRET|ignored/);
});

it('deduplicates domains, drops URL values, skips non-web/credential URLs, and applies exclusions', async () => {
  const result = await parse(
    'url,password\nhttps://sub.acme.test/path?secret=x,PASS\nhttp://acme.test/another,PASS\njavascript:alert(1),PASS\nhttps://user:secret@other.test,PASS\nhttps://mail.gmail.com,PASS\nhttps://a.sendgrid.net,PASS\nhttps://127.0.0.1,PASS\n',
  );
  expect(result.candidates).toHaveLength(1);
  expect(result.candidates[0]?.messageCount).toBe(2);
  expect(result.summary).toMatchObject({ messages: 7, malformed: 3, excluded: 2 });
  expect(JSON.stringify(result)).not.toMatch(/secret|"PASS"|path|another/);
});

it.each([
  '',
  'username,password\nx,secret',
  'url,website\nhttps://acme.test,https://other.test',
  'url,password\n"https://acme.test,secret',
  'url,password\nhttps://acme.test,secret,extra',
])('rejects unsupported CSV without guessing or returning a partial result (%#)', async (text) => {
  await expect(parse(text)).rejects.toThrow(/CSV|column/);
});

it('fails all-or-none at the domain cap and sanitizes stream errors', async () => {
  await expect(
    parse(
      'url,password\n' +
        Array.from({ length: 2001 }, (_, i) => `https://company${i}.test,secret`).join('\n'),
    ),
  ).rejects.toThrow('2,000-domain');
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      c.error(new Error('PRIVATE_READ_ERROR'));
    },
  });
  await expect(parsePasswordCsv(stream, { importedAt: date })).rejects.not.toThrow(
    'PRIVATE_READ_ERROR',
  );
});

it('cancels a stalled reader and returns no partial suggestions', async () => {
  const controller = new AbortController();
  const stream = new ReadableStream<Uint8Array>();
  const pending = parsePasswordCsv(stream, { importedAt: date, signal: controller.signal });
  controller.abort();
  await expect(pending).rejects.toThrow();
});

it('requires explicit confirmation and renewed consent before saving credential-derived domains, rejections, or check history', async () => {
  const result = await parse(
    csv + 'Other,https://other.test,USER_SECRET,PASS_SECRET,NOTE_SECRET\n',
  );
  let state = workspaceReducer(initialState(), { type: 'IMPORT_RESULT', mode: 'personal', result });
  expect(state.personal.companyIds).toEqual([]);
  expect(state.personal.checks).toEqual([{ id: 'PASSWORD_MANAGER', state: 'RUN', runAt: date }]);
  state = workspaceReducer(state, {
    type: 'IMPORT_CONFIRM',
    mode: 'personal',
    domain: 'acme.test',
  });
  state = workspaceReducer(state, {
    type: 'IMPORT_REJECT',
    mode: 'personal',
    domain: 'other.test',
  });
  const oldConsent = savedRecord(state.personal, true);
  expect(oldConsent.companyIds).toEqual([]);
  expect(oldConsent.imports?.rejectedDomains).toEqual([]);
  expect(oldConsent.checks).toBeUndefined();
  expect(JSON.stringify(oldConsent)).not.toMatch(/acme|other.test|PASSWORD_MANAGER/);
  const current = savedRecord(state.personal, true, true);
  expect(current.imports?.rejectedDomains).toEqual(['other.test']);
  expect(current.imports?.pending).toEqual([]);
  expect(current.imports?.summary).toBeNull();
  expect(current.checks).toHaveLength(1);
  expect(SavedSchema.safeParse(current).success).toBe(true);
  expect(SavedSchema.safeParse({ ...current, importConsentVersion: undefined }).success).toBe(
    false,
  );
  expect(JSON.stringify(current)).not.toMatch(
    /USER_SECRET|PASS_SECRET|NOTE_SECRET|URL_SECRET|https:/,
  );
  const id = state.personal.companyIds[0]!;
  const evidence = importedEvidence(id, state.personal.imports!.confirmed[id]!);
  expect(evidence).toMatchObject({ observationMethod: 'PASSWORD_CSV', excerpt: null, url: null });
  expect(evidence.claim).not.toMatch(/mail|Gmail/);
  expect(inferHoldings(['CREDENTIAL_SAVED'])).toEqual([
    {
      holding: 'ACCOUNT',
      confidence: 'LIKELY',
      basis: 'A saved login for this site exists in the file you provided.',
    },
  ]);
  expect(() =>
    validateDataset({ ...catalog, evidence: [...catalog.evidence, evidence] }, 'personal'),
  ).toThrow();
});

it('keeps private new-source selections, progress, and queue when adopting a mail-only remote save', async () => {
  const result = await parse(
    csv + 'Other,https://other.test,USER_SECRET,PASS_SECRET,NOTE_SECRET\n',
  );
  let state = workspaceReducer(initialState(), { type: 'IMPORT_RESULT', mode: 'personal', result });
  state = workspaceReducer(state, {
    type: 'IMPORT_CONFIRM',
    mode: 'personal',
    domain: 'acme.test',
  });
  const actionId = requestId(state.personal.companyIds[0]!, 'ACCESS');
  state = workspaceReducer(state, {
    type: 'ACTION',
    mode: 'personal',
    actionId,
    status: 'DONE',
  });
  const merged = adoptSaved(state.personal, { companyIds: ['spotify'], progress: {} }, true, false);
  expect(merged.progress[actionId]).toBe('DONE');
  expect(savedRecord(merged, true).progress[actionId]).toBeUndefined();
  expect(savedRecord(merged, true, true).progress[actionId]).toBe('DONE');
  expect(merged.companyIds).toEqual(['spotify', ...state.personal.companyIds]);
  expect(merged.imports?.pending).toHaveLength(1);
  expect(merged.checks).toEqual(state.personal.checks);
  expect(PersonalWorkspaceSchema.safeParse(merged).success).toBe(true);
});

it('rejects cross-source signal fabrication and mixed origins', async () => {
  const result = await parse(csv);
  expect(CandidateSchema.safeParse({ ...result.candidates[0], origin: undefined }).success).toBe(
    false,
  );
  expect(
    CandidateSchema.safeParse({
      ...result.candidates[0],
      signal: 'ACCOUNT_RECOVERY',
      signals: ['ACCOUNT_RECOVERY'],
    }).success,
  ).toBe(false);
  expect(
    ImportResultSchema.safeParse({ ...result, summary: { ...result.summary, origin: undefined } })
      .success,
  ).toBe(false);
});
