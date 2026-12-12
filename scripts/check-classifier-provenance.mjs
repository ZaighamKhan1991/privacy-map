import { execFileSync } from 'node:child_process';

// Requires complete history (CI checkout uses fetch-depth: 0). Working-tree edits are
// reviewed now; future commits must introduce a frozen corpus separately from classifier code.
const commits = (path) =>
  new Set(
    execFileSync('git', ['log', '--format=%H', '--', path], { encoding: 'utf8' })
      .trim()
      .split('\n')
      .filter(Boolean),
  );
const heldout = commits('tests/fixtures/heldout.ts');
const classifier = commits('lib/import/subject-signal.ts');
const overlap = [...heldout].filter((commit) => classifier.has(commit));
// This already-published snapshot combined both artifacts. Its existence cannot
// establish independent authorship; see docs/PROVENANCE.md. Exempt only this exact
// historical commit, never later changes or additional commits automatically.
const acknowledgedSnapshot = '853f72944d43493d5c509bfb28bdf22af3360d49';
const violations = overlap.filter((commit) => commit !== acknowledgedSnapshot);
if (overlap.includes(acknowledgedSnapshot)) {
  console.warn(
    'Historical combined snapshot acknowledged; independence is unverified:',
    acknowledgedSnapshot,
  );
}
if (violations.length) {
  console.error(
    'Held-out subjects and classifier code were edited in the same commit:',
    ...violations,
  );
  process.exitCode = 1;
} else
  console.info('No unacknowledged combined classifier/held-out commits. See docs/PROVENANCE.md.');
