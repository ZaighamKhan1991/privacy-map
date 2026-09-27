import { expect, it } from 'vitest';
import { classifySubject } from '../lib/import/mbox';
import { subjects } from './fixtures/subjects';
import { trackerSnapshot } from '../lib/data/trackers';
import { publicWebsiteRequests } from '../lib/domain/trackers';

it('records synthetic corpus and bundled snapshot measurements', () => {
  const groups = Object.fromEntries(
    ['positive', 'marketing', 'adversarial'].map((kind) => {
      const rows = subjects.filter((s) => s.kind === kind);
      return [
        kind,
        {
          total: rows.length,
          correct: rows.filter((s) => classifySubject(s.subject) === s.expected).length,
          strongFalsePositives: rows.filter(
            (s) =>
              s.expected === 'BULK' &&
              ['SHIPPING', 'TRANSACTION'].includes(classifySubject(s.subject)),
          ).length,
        },
      ];
    }),
  );
  const sites = trackerSnapshot.records.flatMap((r) => r.exampleSites);
  const newlyReachablePairs = trackerSnapshot.records.reduce(
    (n, r) =>
      n +
      r.exampleSites.filter((s) => s.startsWith('www.') && !r.exampleSites.includes(s.slice(4)))
        .length,
    0,
  );
  const times = (site: string) => {
    publicWebsiteRequests(site);
    const ms = Array.from({ length: 20 }, () => {
      const start = performance.now();
      publicWebsiteRequests(site);
      return performance.now() - start;
    }).sort((a, b) => a - b);
    return { site, matches: publicWebsiteRequests(site).length, medianMs: ms[10], maxMs: ms[19] };
  };
  const measurements = {
    groups,
    totalExampleSites: sites.length,
    wwwExampleSites: sites.filter((s) => s.startsWith('www.')).length,
    newlyReachablePairs,
    timing: [times('unlisted.example'), times('ballotpedia.org')],
  };
  console.log(JSON.stringify(measurements));
  expect(sites.length).toBe(32537);
});
