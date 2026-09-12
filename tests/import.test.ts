import { describe, expect, it } from 'vitest';
import { parseMbox, senderDomain, classifySubject } from '../lib/import/mbox';
import { registrableDomain, discoveredId, excludedSenders } from '../lib/data/senders';
import { emptyImport } from '../lib/import/models';
import {
  candidateCompanyId,
  importedEvidence,
  PersonalWorkspaceSchema,
  adoptSaved,
} from '../lib/import/workspace';
import { initialState, workspaceReducer, workspaceCounts } from '../lib/domain/workspace';
import { catalog } from '../lib/data/catalog';
import { validateRelationship } from '../lib/domain/graph';
import { EvidenceSchema, validateDataset } from '../lib/domain/models';
import { calculateScore } from '../lib/domain/scoring';
import { resultFor } from './import-fixture';
const date = '2026-09-08';
const message = (from: string, subject: string, body = 'Private body: never retained.') =>
  `From export@example.test Tue Sep  8 12:00:00 2026\r\nFrom: ${from}\r\nSubject: ${subject}\r\n\r\n${body}\r\n\r\n`;
function stream(text: string, chunkSize = 31) {
  const bytes = new TextEncoder().encode(text);
  let offset = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= bytes.length) controller.close();
      else {
        controller.enqueue(bytes.slice(offset, offset + chunkSize));
        offset += chunkSize;
      }
    },
  });
}
const parse = (text: string, chunkSize?: number) =>
  parseMbox(stream(text, chunkSize), { importedAt: date });
function load(result = resultFor()) {
  return workspaceReducer(initialState(), { type: 'IMPORT_RESULT', mode: 'personal', result });
}
function confirmed(domain = 'acme.test') {
  return workspaceReducer(load(resultFor(domain)), {
    type: 'IMPORT_CONFIRM',
    mode: 'personal',
    domain,
  });
}
describe('bounded local MBOX parsing', () => {
  it('handles folded headers, CRLF/chunk boundaries, dedupe and strongest signal without retaining message text', async () => {
    const result = await parse(
      message('Service\r\n <unique-person@mail.acme.test>', 'newsletter') +
        message('other@acme.test', 'Please RESET YOUR PASSWORD now'),
      1,
    );
    expect(result.candidates).toEqual([
      {
        domain: 'acme.test',
        signal: 'ACCOUNT_RECOVERY',
        signals: ['ACCOUNT_RECOVERY', 'BULK'],
        messageCount: 2,
        importedAt: date,
      },
    ]);
    const serialized = JSON.stringify(result);
    for (const privateText of [
      'unique-person',
      'Private body',
      'newsletter',
      'Please RESET YOUR PASSWORD',
    ])
      expect(serialized).not.toContain(privateText);
    expect(Object.keys(result.candidates[0]!)).toEqual([
      'domain',
      'signal',
      'signals',
      'messageCount',
      'importedAt',
    ]);
  });
  it.each([
    ['reset your password', 'ACCOUNT_RECOVERY'],
    ['password reset', 'ACCOUNT_RECOVERY'],
    ['verify your email', 'ACCOUNT_RECOVERY'],
    ['confirm your email', 'ACCOUNT_RECOVERY'],
    ['privacy policy', 'POLICY_NOTICE'],
    ['terms of service', 'POLICY_NOTICE'],
    ['terms of use', 'POLICY_NOTICE'],
    ['changes to our terms', 'POLICY_NOTICE'],
    ['receipt', 'TRANSACTION'],
    ['invoice', 'TRANSACTION'],
    ['order confirmation', 'TRANSACTION'],
    ['your order', 'TRANSACTION'],
    ['welcome to', 'SIGNUP'],
    ['thanks for signing up', 'SIGNUP'],
    ['your new account', 'SIGNUP'],
    ['A special offer', 'BULK'],
  ])('classifies %s as %s', async (subject, signal) => {
    expect(
      (await parse(message('hello@acme.test', subject.toUpperCase()))).candidates[0]?.signal,
    ).toBe(signal);
  });
  it('handles encoded subjects, including adjacent encoded words and folding', () => {
    expect(classifySubject('=?UTF-8?B?UGFzc3dvcmQgcmVzZXQ=?=')).toBe('ACCOUNT_RECOVERY');
    expect(classifySubject('=?UTF-8?Q?privacy_?=\r\n =?UTF-8?Q?policy?=')).toBe('POLICY_NOTICE');
    expect(classifySubject('=?bad-charset?B?broken?=')).toBe('BULK');
  });
  it('uses the requested multi-part suffixes and excludes bare suffixes', () => {
    for (const suffix of [
      'co.uk',
      'org.uk',
      'ac.uk',
      'com.au',
      'co.jp',
      'co.nz',
      'co.in',
      'com.br',
    ]) {
      expect(registrableDomain(`mail.bbc.${suffix}`)).toBe(`bbc.${suffix}`);
      expect(registrableDomain(suffix)).toBeNull();
    }
    expect(registrableDomain('news.bbc.co.uk')).toBe('bbc.co.uk');
    expect(registrableDomain('mail.ACME.test')).toBe('acme.test');
  });
  it('excludes delivery domains before suffix collapse, plus personal mail providers', async () => {
    const result = await parse(
      [...excludedSenders, 'gmail.com', 'child.sendgrid.net']
        .map((domain) => message(`notice@${domain}`, 'Your order'))
        .join(''),
    );
    expect(result.candidates).toEqual([]);
    expect(result.summary.excluded).toBe(excludedSenders.length + 2);
  });
  it('skips malformed, ambiguous, oversized and repeated From headers', async () => {
    for (const from of [
      'missing',
      'x@localhost',
      'x@127.0.0.1',
      'x@-acme.test',
      'x@a..test',
      '<x@acme.test>, <y@other.test>',
      'x@acme.test trailing',
      'x@a.test\r\nFrom: y@b.test',
    ]) {
      const result = await parse(message(from, 'welcome to'));
      expect(result.candidates).toHaveLength(0);
      expect(result.summary.malformed).toBe(1);
    }
    expect(
      (await parse(message(`${'x'.repeat(18000)}@acme.test`, 'welcome to'))).summary.malformed,
    ).toBe(1);
    expect(senderDomain('"Name" <x@mail.acme.test>')).toBe('mail.acme.test');
  });
  it('never classifies body headers or unescaped prose as message headers', async () => {
    const body =
      'From: receipt@evil.test\nSubject: password reset\nFrom a person who wrote this\n>From test@example.test Tue Sep  8 12:00:00 2026';
    const result = await parse(message('hello@acme.test', 'newsletter', body));
    expect(result.candidates.map((c) => [c.domain, c.signal])).toEqual([['acme.test', 'BULK']]);
  });
  it('bounds huge body lines, reports progress and keeps the next message intact', async () => {
    const text =
      message('x@acme.test', 'receipt', 'x'.repeat(2_000_000)) +
      message('x@other.test', 'welcome to');
    const progress: number[] = [];
    const result = await parseMbox(stream(text, 65536), {
      importedAt: date,
      onProgress: (n) => progress.push(n),
    });
    expect(result.candidates).toHaveLength(2);
    expect(progress.at(-1)).toBe(new TextEncoder().encode(text).length);
  });
  it('rejects unsupported files, cancels streams and does not return partial results', async () => {
    await expect(parse('PK zip data')).rejects.toThrow('No supported MBOX');
    const controller = new AbortController();
    controller.abort();
    await expect(
      parseMbox(stream(message('x@acme.test', 'receipt')), {
        importedAt: date,
        signal: controller.signal,
      }),
    ).rejects.toThrow();
    let cancelled = false;
    const abort = new AbortController();
    const source = new ReadableStream<Uint8Array>({
      pull(c) {
        c.enqueue(new TextEncoder().encode(message('x@acme.test', 'receipt')));
        abort.abort();
      },
      cancel() {
        cancelled = true;
      },
    });
    await expect(parseMbox(source, { importedAt: date, signal: abort.signal })).rejects.toThrow();
    expect(cancelled).toBe(true);
  });
});
describe('import confirmation and provenance', () => {
  it('requires an explicit confirmation, preserves decisions on re-import and forgets only the queue/summary', () => {
    let state = load();
    expect(state.personal.companyIds).toEqual([]);
    state = workspaceReducer(state, {
      type: 'IMPORT_REJECT',
      mode: 'personal',
      domain: 'acme.test',
    });
    state = workspaceReducer(state, {
      type: 'IMPORT_RESULT',
      mode: 'personal',
      result: resultFor(),
    });
    expect(state.personal.imports!.pending).toEqual([]);
    state = workspaceReducer(state, { type: 'IMPORT_FORGET', mode: 'personal' });
    expect(state.personal.imports!.summary).toBeNull();
    expect(state.personal.imports!.rejectedDomains).toEqual(['acme.test']);
  });
  it('keeps discovered companies out of bundled datasets and never infers a parent product', () => {
    const state = confirmed('google.com');
    expect(state.personal.companyIds).toEqual([discoveredId('google.com')]);
    expect(state.personal.imports!.discovered[0]).toMatchObject({
      domain: 'google.com',
      reviewed: false,
      category: 'Unknown',
    });
    expect(catalog.companies).toHaveLength(12);
    expect(workspaceCounts(state.personal, catalog).companies).toBe(1);
    expect(calculateScore('personal', catalog).score).toBeNull();
  });
  it('matches exact catalog domains, preserving whether the selection was manual', () => {
    const state = confirmed('spotify.com');
    expect(state.personal.companyIds).toEqual(['spotify']);
    expect(state.personal.imports!.importedOnlyIds).toEqual(['spotify']);
    expect(state.personal.imports!.discovered).toEqual([]);
    let manual = workspaceReducer(initialState(), {
      type: 'ADD',
      mode: 'personal',
      companyId: 'spotify',
    });
    manual = workspaceReducer(manual, {
      type: 'IMPORT_RESULT',
      mode: 'personal',
      result: resultFor('spotify.com'),
    });
    manual = workspaceReducer(manual, {
      type: 'IMPORT_CONFIRM',
      mode: 'personal',
      domain: 'spotify.com',
    });
    expect(manual.personal.imports!.importedOnlyIds).toEqual([]);
  });
  it('rejects demo/stale-mode import mutations and fabricated confirmations', () => {
    const state = { ...load(), mode: 'demo' as const };
    expect(
      workspaceReducer(state, { type: 'IMPORT_CONFIRM', mode: 'personal', domain: 'acme.test' }),
    ).toBe(state);
    expect(
      workspaceReducer(load(), { type: 'IMPORT_CONFIRM', mode: 'demo', domain: 'acme.test' })
        .personal.companyIds,
    ).toEqual([]);
    expect(
      workspaceReducer(initialState(), {
        type: 'IMPORT_CONFIRM',
        mode: 'personal',
        domain: 'acme.test',
      }).personal.companyIds,
    ).toEqual([]);
  });
  it('validates observation scope, null content, and relationship ownership', () => {
    const candidate = resultFor().candidates[0]!;
    const id = candidateCompanyId(candidate);
    const evidence = importedEvidence(id, candidate);
    expect(EvidenceSchema.safeParse(evidence).success).toBe(true);
    for (const patch of [
      { sourceKind: 'SIMULATED' },
      { excerpt: 'private subject' },
      { url: 'https://acme.test' },
      { scope: 'GENERAL_POLICY' },
    ])
      expect(EvidenceSchema.safeParse({ ...evidence, ...patch }).success).toBe(false);
    const relation = {
      id: 'r',
      from: 'subject',
      to: id,
      kind: 'IMPORTED_CANDIDATE',
      evidenceId: evidence.id,
      isDemo: false,
    };
    expect(validateRelationship(relation, [evidence], 'personal')).not.toBeNull();
    expect(validateRelationship({ ...relation, to: 'gmail' }, [evidence], 'personal')).toBeNull();
    expect(validateRelationship(relation, [evidence], 'demo')).toBeNull();
    expect(() =>
      validateDataset({ ...catalog, evidence: [...catalog.evidence, evidence] }, 'personal'),
    ).toThrow();
  });
  it('rejects invalid persisted discoveries and retains session imports during ordinary cross-tab adoption', () => {
    const state = confirmed().personal;
    expect(PersonalWorkspaceSchema.safeParse(state).success).toBe(true);
    expect(PersonalWorkspaceSchema.safeParse({ ...state, imports: emptyImport() }).success).toBe(
      false,
    );
    const adopted = adoptSaved(state, { companyIds: ['gmail'], progress: {} }, false);
    expect(adopted.companyIds).toEqual(['gmail', discoveredId('acme.test')]);
    expect(adopted.imports?.confirmed).toEqual(state.imports!.confirmed);
    expect(PersonalWorkspaceSchema.safeParse(adopted).success).toBe(true);
  });
});
