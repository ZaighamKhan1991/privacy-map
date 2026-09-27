import { expect, it, vi } from 'vitest';
import { trackerSnapshot } from '../lib/data/trackers';
import {
  TrackerSnapshotSchema,
  TRACKER_SOURCE_URL,
  selectTrackerRecord,
  validatePublicRequestEdge,
} from '../lib/domain/tracker-schema';
import { publicWebsiteRequests, createPublicRequestLookup } from '../lib/domain/trackers';
import { validateRelationship } from '../lib/domain/graph';

const snapshot = TrackerSnapshotSchema.parse({
  version: 1,
  source: TRACKER_SOURCE_URL,
  licence: 'CC-BY-NC-SA-4.0',
  region: 'US',
  retrievedAt: '2026-09-13',
  revision: 'a'.repeat(40),
  upstreamDate: '2026-08-20',
  records: [
    { domain: 'google-analytics.com', owner: 'Google LLC', exampleSites: ['sample.example'] },
  ],
});
it('bundles a dated validated public snapshot and selects only exact resource example sites', () => {
  expect(TrackerSnapshotSchema.safeParse(trackerSnapshot).success).toBe(true);
  expect(trackerSnapshot.records).toHaveLength(8);
  const selected = selectTrackerRecord({
    domain: 'google-analytics.com',
    owner: { name: 'Google LLC', displayName: 'ignored' },
    resources: [
      {
        exampleSites: ['sample.example', 'sample.example'],
        url: 'https://ignore.example/private/path',
      },
    ],
    topInitiators: [{ domain: 'never.example' }],
    cookies: 99,
  });
  expect(selected).toEqual(snapshot.records[0]);
  expect(JSON.stringify(selected)).not.toMatch(/private|ignore|cookies|never/);
});
it('requires exact site/tracker/owner/revision bindings and never creates personal relationships', () => {
  const lookup = createPublicRequestLookup(snapshot);
  const edges = lookup('sample.example');
  expect(edges).toHaveLength(1);
  expect(edges[0]?.kind).toBe('PUBLIC_WEBSITE_REQUEST');
  for (const site of [
    'www.sample.example',
    'sub.sample.example',
    'sample.example.evil.test',
    'https://sample.example',
    'SAMPLE.EXAMPLE',
  ])
    expect(lookup(site)).toEqual([]);
  for (const change of [
    { site: 'elsewhere.example' },
    { tracker: 'facebook.net' },
    { owner: 'Invented' },
    { revision: 'b'.repeat(40) },
    { retrievedAt: '2026-09-12' },
    { kind: 'SOLD_TO' },
    { kind: 'TRAINED_ON' },
    { email: 'private@x.test' },
  ])
    expect(validatePublicRequestEdge({ ...edges[0], ...change }, snapshot)).toBeNull();
  for (const kind of ['PUBLIC_WEBSITE_REQUEST', 'SOLD_TO', 'TRAINED_ON'])
    expect(
      validateRelationship(
        {
          id: 'bad',
          from: 'subject',
          to: 'sample.example',
          kind,
          evidenceId: 'fake',
          isDemo: false,
        },
        [],
        'personal',
      ),
    ).toBeNull();
});
it('rejects unlicensed, duplicated and unvalidated snapshot fields', () => {
  for (const change of [
    { licence: 'MIT' },
    { retrievedAt: 'today' },
    { records: [...snapshot.records, ...snapshot.records] },
    { records: [{ ...snapshot.records[0], exampleSites: ['sample.example', 'sample.example'] }] },
    { cookies: 'private' },
  ])
    expect(TrackerSnapshotSchema.safeParse({ ...snapshot, ...change }).success).toBe(false);
});

it('normalizes exactly one leading www in snapshot sites, deduplicates pairs and preserves all other labels', () => {
  const input = {
    ...snapshot,
    records: [
      {
        ...snapshot.records[0]!,
        exampleSites: [
          'www.example.test',
          'example.test',
          'shop.other.test',
          'example.test.co',
          'www.www.double.test',
          'www.test',
        ],
      },
    ],
  };
  const lookup = createPublicRequestLookup(input);
  const [edge] = lookup('example.test');
  expect(lookup('example.test')).toHaveLength(1);
  expect(validatePublicRequestEdge(edge, input)).toEqual(edge);
  for (const site of [
    'other.test',
    'example.test.evil',
    'EXAMPLE.TEST',
    'example.test.',
    'double.test',
    'test',
  ])
    expect(lookup(site)).toEqual([]);
  expect(lookup('shop.other.test')).toHaveLength(1);
  expect(lookup('example.test.co')).toHaveLength(1);
  expect(lookup('www.double.test')).toHaveLength(1);
  expect(
    createPublicRequestLookup({
      ...input,
      records: [{ ...input.records[0]!, exampleSites: ['example.test.co'] }],
    })('example.test'),
  ).toEqual([]);
  input.records[0]!.owner = 'changed after validation';
  input.records[0]!.exampleSites.push('injected.test');
  expect(lookup('injected.test')).toEqual([]);
  expect(lookup('example.test')[0]?.owner).toBe('Google LLC');
});
it('does not revalidate the bundled snapshot per display call', () => {
  const parse = vi.spyOn(TrackerSnapshotSchema, 'parse');
  const safeParse = vi.spyOn(TrackerSnapshotSchema, 'safeParse');
  try {
    for (let i = 0; i < 100; i++) {
      expect(publicWebsiteRequests('411.com').length).toBeGreaterThan(0);
      expect(publicWebsiteRequests('absent.example')).toEqual([]);
    }
    expect(parse).not.toHaveBeenCalled();
    expect(safeParse).not.toHaveBeenCalled();
  } finally {
    parse.mockRestore();
    safeParse.mockRestore();
  }
});
