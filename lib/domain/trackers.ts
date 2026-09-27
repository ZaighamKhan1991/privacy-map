import { trackerSnapshot } from '../data/trackers';
import {
  normalizeExampleSite,
  PublicRequestEdgeSchema,
  TrackerSnapshotSchema,
} from './tracker-schema';

// Validate once, copying untrusted input into a private snapshot. Never cache a caller's mutable
// object by identity: edits after validation must not alter the trusted lookup.
export function createPublicRequestLookup(input: unknown) {
  const snapshot = TrackerSnapshotSchema.parse(input);
  const index = new Map<string, { domain: string; owner: string }[]>();
  for (const record of snapshot.records) {
    for (const site of new Set(record.exampleSites.map(normalizeExampleSite))) {
      // Removing www from a two-label site can leave a bare TLD, never a valid company site.
      if (!PublicRequestEdgeSchema.shape.site.safeParse(site).success) continue;
      const matches = index.get(site) ?? [];
      matches.push({ domain: record.domain, owner: record.owner });
      index.set(site, matches);
    }
  }
  return (site: string) =>
    (index.get(site) ?? []).map((record) => ({
      kind: 'PUBLIC_WEBSITE_REQUEST' as const,
      site,
      tracker: record.domain,
      owner: record.owner,
      revision: snapshot.revision,
      retrievedAt: snapshot.retrievedAt,
    }));
}
// The bundled display path does not parse or scan the snapshot on each component render.
export const publicWebsiteRequests = createPublicRequestLookup(trackerSnapshot);
