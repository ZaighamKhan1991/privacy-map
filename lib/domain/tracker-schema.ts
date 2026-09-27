import { z } from 'zod';
import { isDomain } from '../data/senders.ts';

export const TRACKER_SOURCE_URL = 'https://github.com/duckduckgo/tracker-radar';
export const TRACKER_LICENSE_URL = 'https://creativecommons.org/licenses/by-nc-sa/4.0/';
export const TRACKER_SAMPLE_DOMAINS = [
  'google-analytics.com',
  'googletagmanager.com',
  'doubleclick.net',
  'facebook.net',
  'scorecardresearch.com',
  'amazon-adsystem.com',
  'adnxs.com',
  'adsrvr.org',
] as const;
const domain = z.string().max(253).refine(isDomain);
const plain = z
  .string()
  .min(1)
  .max(180)
  .refine((s) => !/[<>\u0000-\u001f]/.test(s));
export const TrackerRecordSchema = z
  .object({
    domain,
    owner: plain,
    exampleSites: z.array(domain).max(100000),
  })
  .strict()
  .refine((r) => new Set(r.exampleSites).size === r.exampleSites.length, 'Duplicate site.');
export const TrackerSnapshotSchema = z
  .object({
    version: z.literal(1),
    source: z.literal(TRACKER_SOURCE_URL),
    licence: z.literal('CC-BY-NC-SA-4.0'),
    retrievedAt: z.iso.date(),
    revision: z.string().regex(/^[a-f0-9]{40}$/),
    upstreamDate: z.iso.date(),
    region: z.literal('US'),
    records: z.array(TrackerRecordSchema).min(1).max(TRACKER_SAMPLE_DOMAINS.length),
  })
  .strict()
  .refine(
    (s) =>
      new Set(s.records.map((r) => r.domain)).size === s.records.length &&
      s.records.every((r) => (TRACKER_SAMPLE_DOMAINS as readonly string[]).includes(r.domain)),
    'Unexpected or duplicate tracker domain.',
  );
export type TrackerSnapshot = z.infer<typeof TrackerSnapshotSchema>;

// Only these upstream fields are selected; URLs, regexes, cookies and request data are discarded.
export function selectTrackerRecord(input: unknown) {
  const raw = z
    .object({
      domain,
      owner: z.object({ name: plain }),
      resources: z.array(z.object({ exampleSites: z.array(domain).optional() })).max(100000),
    })
    .parse(input);
  return TrackerRecordSchema.parse({
    domain: raw.domain,
    owner: raw.owner.name,
    exampleSites: [...new Set(raw.resources.flatMap((r) => r.exampleSites ?? []))].sort(),
  });
}
export const PublicRequestEdgeSchema = z
  .object({
    kind: z.literal('PUBLIC_WEBSITE_REQUEST'),
    site: domain,
    tracker: domain,
    owner: plain,
    revision: z.string().regex(/^[a-f0-9]{40}$/),
    retrievedAt: z.iso.date(),
  })
  .strict();
// Only the conventional www prefix is an alias. Preserve case, trailing dots and all other labels.
export function normalizeExampleSite(site: string) {
  return site.replace(/^www\./, '');
}
export function validatePublicRequestEdge(input: unknown, snapshot: TrackerSnapshot) {
  const edge = PublicRequestEdgeSchema.safeParse(input);
  const data = TrackerSnapshotSchema.safeParse(snapshot);
  if (!edge.success || !data.success) return null;
  const e = edge.data;
  return e.revision === data.data.revision &&
    e.retrievedAt === data.data.retrievedAt &&
    data.data.records.some(
      (r) =>
        r.domain === e.tracker &&
        r.owner === e.owner &&
        r.exampleSites.some((site) => normalizeExampleSite(site) === e.site),
    )
    ? e
    : null;
}
