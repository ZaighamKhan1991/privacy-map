import { ActionStatus, Dataset, Mode, Workspace } from './models';
import { catalog } from '../data/catalog';
import { demo } from '../data/demo';

export type AppState = { mode: Mode | null; personal: Workspace; demo: Workspace };
export const emptyWorkspace = (): Workspace => ({ companyIds: [], progress: {} });
export const initialState = (): AppState => ({
  mode: null,
  personal: emptyWorkspace(),
  demo: { companyIds: demo.companies.map((c) => c.id), progress: {} },
});
export type Event =
  | { type: 'MODE'; mode: Mode }
  | { type: 'ADD'; mode: Mode; companyId: string }
  | { type: 'REMOVE'; mode: Mode; companyId: string }
  | { type: 'ACTION'; mode: Mode; actionId: string; status: ActionStatus }
  | { type: 'RESTORE'; workspace: Workspace }
  | { type: 'ADOPT'; workspace: Workspace }
  | { type: 'RESET_DEMO' }
  | { type: 'CLEAR' };
export function workspaceReducer(state: AppState, event: Event): AppState {
  if (event.type === 'CLEAR') return initialState();
  if (event.type === 'MODE') return { ...state, mode: event.mode };
  if (event.type === 'RESET_DEMO') return { ...state, demo: initialState().demo };
  if (event.type === 'RESTORE') return { ...state, mode: 'personal', personal: event.workspace };
  if (event.type === 'ADOPT') return { ...state, personal: event.workspace };
  // Also reject stale personal controls after the active workspace changes to demo.
  if (
    (event.type === 'ADD' || event.type === 'REMOVE') &&
    (event.mode !== 'personal' || state.mode === 'demo')
  )
    return state;
  if (event.type === 'ADD') {
    if (
      !catalog.companies.some((c) => c.id === event.companyId) ||
      state.personal.companyIds.includes(event.companyId)
    )
      return state;
    return {
      ...state,
      personal: { ...state.personal, companyIds: [...state.personal.companyIds, event.companyId] },
    };
  }
  if (event.type === 'REMOVE') {
    const progress = { ...state.personal.progress };
    for (const action of catalog.actions.filter((a) => a.companyId === event.companyId))
      delete progress[action.id];
    return {
      ...state,
      personal: {
        companyIds: state.personal.companyIds.filter((id) => id !== event.companyId),
        progress,
      },
    };
  }
  const workspace = state[event.mode];
  const data = event.mode === 'demo' ? demo : catalog;
  const action = data.actions.find((a) => a.id === event.actionId);
  if (!action || !workspace.companyIds.includes(action.companyId)) return state;
  // Opening instructions cannot demote a self-marked completed task.
  if (
    ['OPENED', 'OPEN_REQUESTED'].includes(event.status) &&
    workspace.progress[action.id] === 'DONE'
  )
    return state;
  return {
    ...state,
    [event.mode]: { ...workspace, progress: { ...workspace.progress, [action.id]: event.status } },
  };
}
export function workspaceCounts(workspace: Workspace, data: Dataset) {
  const companies = data.companies.filter((c) => workspace.companyIds.includes(c.id));
  const actions = data.actions.filter((a) => companies.some((c) => c.id === a.companyId));
  return {
    companies: companies.length,
    actions: actions.length,
    done: actions.filter((a) => workspace.progress[a.id] === 'DONE').length,
    reviewedPolicies: companies.filter((c) =>
      data.facts.some((f) => f.companyId === c.id && f.value !== 'Unknown'),
    ).length,
  };
}
