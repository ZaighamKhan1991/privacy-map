// Manual developer command only. Never run by app, build, tests, or CI.
// Tracker Radar data: Copyright Duck Duck Go, Inc.; CC BY-NC-SA 4.0.
import { writeFile, rename, unlink } from 'node:fs/promises';
import { Buffer } from 'node:buffer';
import { fileURLToPath } from 'node:url';
import {
  TrackerSnapshotSchema,
  TRACKER_SAMPLE_DOMAINS,
  selectTrackerRecord,
  TRACKER_SOURCE_URL,
} from '../lib/domain/tracker-schema.ts';

async function read(url, limit = 32 * 1024 * 1024) {
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
    headers: { Accept: 'application/json', 'User-Agent': 'privacy-map-manual-public-snapshot' },
  });
  if (!response.ok || !response.body)
    throw new Error(`Public dataset request failed (${response.status}).`);
  const reader = response.body.getReader();
  const parts = [];
  let size = 0;
  try {
    while (true) {
      const r = await reader.read();
      if (r.done) break;
      size += r.value.byteLength;
      if (size > limit) throw new Error('Dataset response exceeds size limit.');
      parts.push(r.value);
    }
  } finally {
    await reader.cancel();
    reader.releaseLock();
  }
  return Buffer.concat(parts).toString('utf8');
}
const metadata = JSON.parse(
  await read('https://api.github.com/repos/duckduckgo/tracker-radar/commits/main', 512 * 1024),
);
if (!/^[a-f0-9]{40}$/.test(metadata.sha)) throw new Error('Invalid upstream revision.');
const root = `https://raw.githubusercontent.com/duckduckgo/tracker-radar/${metadata.sha}/`;
const licence = await read(root + 'LICENSE', 512 * 1024);
if (
  !licence.includes('Licensed under the CC BY-NC-SA 4.0 license') ||
  !licence.includes('https://creativecommons.org/licenses/by-nc-sa/4.0/')
)
  throw new Error('Licence changed; review before refreshing.');
const records = [];
for (const domain of TRACKER_SAMPLE_DOMAINS) {
  const record = selectTrackerRecord(JSON.parse(await read(root + `domains/US/${domain}.json`)));
  if (record.domain !== domain) throw new Error('Tracker domain binding mismatch.');
  records.push(record);
}
const snapshot = TrackerSnapshotSchema.parse({
  version: 1,
  source: TRACKER_SOURCE_URL,
  licence: 'CC-BY-NC-SA-4.0',
  retrievedAt: new Date().toISOString().slice(0, 10),
  revision: metadata.sha,
  upstreamDate: String(metadata.commit.committer.date).slice(0, 10),
  region: 'US',
  records,
});
const output = fileURLToPath(new URL('../lib/data/trackers.ts', import.meta.url));
const temporary = output + '.pending';
let owned = false;
try {
  await writeFile(
    temporary,
    `// Derived from DuckDuckGo Tracker Radar. Copyright Duck Duck Go, Inc.\n// CC BY-NC-SA 4.0: https://creativecommons.org/licenses/by-nc-sa/4.0/\n// Filtered to eight US tracker records; retains exact example-site request samples only.\n// Manually retrieved ${snapshot.retrievedAt}; upstream revision ${snapshot.revision}.\n// Non-commercial, attribution and share-alike terms apply to this derived data.\nimport { TrackerSnapshotSchema } from '../domain/tracker-schema';\nexport const trackerSnapshot = TrackerSnapshotSchema.parse(${JSON.stringify(snapshot, null, 2)});\n`,
    { flag: 'wx' },
  );
  owned = true;
  await rename(temporary, output);
  owned = false;
  console.log(
    `Retained ${records.length} tracker records and ${records.reduce((n, r) => n + r.exampleSites.length, 0)} exact example-site pairs, retrieved ${snapshot.retrievedAt}.`,
  );
} finally {
  if (owned) await unlink(temporary).catch(() => {});
}
