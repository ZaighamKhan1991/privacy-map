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
if (overlap.length) {
  console.error(
    'Held-out subjects and classifier code were edited in the same commit:',
    ...overlap,
  );
  process.exitCode = 1;
} else console.info('Classifier/held-out commit histories are separate.');
