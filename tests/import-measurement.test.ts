import { it, expect } from 'vitest';
import { initialState, workspaceReducer } from '../lib/domain/workspace';
import { graphNodes } from '../lib/domain/graph';
import { ownershipGroups } from '../lib/domain/ownership';
import { resultFor } from './import-fixture';
it('measures 300 synthetic domains', () => {
  const candidates = Array.from(
    { length: 300 },
    (_, i) => resultFor(`sender${i}.test`, 'BULK').candidates[0]!,
  );
  const read = workspaceReducer(initialState(), {
    type: 'IMPORT_RESULT',
    mode: 'personal',
    result: { candidates, summary: { ...resultFor().summary, candidates: 300, messages: 300 } },
  });
  const state = workspaceReducer(read, {
    type: 'IMPORT_CONFIRM_BATCH',
    mode: 'personal',
    candidates,
  });
  const companies = state.personal.imports!.discovered;
  console.log(
    JSON.stringify({
      nodes: graphNodes(companies).map(({ label, count }) => ({ label, count })),
      owners: ownershipGroups(companies).map(({ owner, members }) => ({
        owner,
        count: members.length,
      })),
    }),
  );
  expect(companies).toHaveLength(300);
  expect(graphNodes(companies).map(({ label, count }) => ({ label, count }))).toEqual([
    { label: 'Unknown', count: 300 },
  ]);
  expect(
    ownershipGroups(companies).map(({ owner, members }) => ({ owner, count: members.length })),
  ).toEqual([{ owner: 'Owner not reviewed', count: 300 }]);
});
