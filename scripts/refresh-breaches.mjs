import { open, rename, rm } from 'node:fs/promises';
import { BreachSnapshotSchema, trimBreaches } from '../lib/domain/breach-schema.ts';

// Developer-only refresh: one public list, no address/domain query and no credential.
const response = await fetch('https://haveibeenpwned.com/api/v3/breaches', {
  headers: { 'User-Agent': 'Privacy-Map-Snapshot-Refresh', Accept: 'application/json' },
  redirect: 'error',
  signal: AbortSignal.timeout(30000),
});
if (!response.ok)
  throw new Error(
    `Public breach-list refresh failed (${response.status}); existing snapshot kept.`,
  );
const reader = response.body.getReader();
let body = '',
  size = 0;
const decoder = new TextDecoder();
try {
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    size += chunk.value.byteLength;
    if (size > 10 * 1024 * 1024) throw new Error('Public breach list exceeded the refresh limit.');
    body += decoder.decode(chunk.value, { stream: true });
  }
  body += decoder.decode();
} finally {
  await reader.cancel().catch(() => {});
  reader.releaseLock();
}
const snapshot = BreachSnapshotSchema.parse({
  retrievedAt: new Date().toISOString().slice(0, 10),
  breaches: trimBreaches(JSON.parse(body)),
});
const destination = new URL('../lib/data/breaches.ts', import.meta.url);
const temporary = new URL('../lib/data/breaches.ts.tmp', import.meta.url);
const content = `// Public metadata from Have I Been Pwned, https://haveibeenpwned.com/ — CC BY 4.0.\n// Filtered/trimmed by npm run breaches:refresh; never fetched by the app.\nimport { BreachSnapshotSchema } from '../domain/breach-schema';\nexport const breachSnapshot = BreachSnapshotSchema.parse(${JSON.stringify(snapshot, null, 2)});\nexport const retrievedAt = breachSnapshot.retrievedAt;\n`;
// Acquire ownership before cleanup; a concurrent refresh must not delete another run's file.
const file = await open(temporary, 'wx');
try {
  await file.writeFile(content);
  await file.close();
  await rename(temporary, destination);
} finally {
  await file.close();
  await rm(temporary, { force: true });
}
console.log(
  `Bundled ${snapshot.breaches.length} public breach records, retrieved ${snapshot.retrievedAt}.`,
);
