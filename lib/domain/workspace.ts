import { z } from 'zod';
import { ActionStatus, ActionStatusSchema, Dataset, Mode, ModeSchema, Workspace } from './models';
import { catalog } from '../data/catalog';
import { demo } from '../data/demo';
import {
  emptyImport,
  ImportResult,
  ImportResultSchema,
  MAX_DOMAINS,
  DiscoveredCompanySchema,
  CandidateSchema,
  MonthRanges,
} from '../import/models';
import { allCompanies, candidateCompanyId, PersonalWorkspaceSchema } from '../import/workspace';
import { workspaceActions } from './requests';
import { isClassificationRefresh } from '../import/inference';
import { recordCheck } from './checks';
import {
  AuditKindSchema,
  AuditReportSchema,
  AuditReportsSchema,
  AuditReport,
  AuditKind,
} from './self-audit';

export type AppState = {
  mode: Mode | null;
  personal: Workspace;
  demo: Workspace;
  importQueueVersion: number;
  importMonthRanges: MonthRanges;
};
export const emptyWorkspace = (): Workspace => ({ companyIds: [], progress: {} });
export const initialState = (): AppState => ({
  mode: null,
  importQueueVersion: 0,
  importMonthRanges: {},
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
  | { type: 'BREACH_CHECK_RUN'; date: string }
  | { type: 'AUDIT_REPORT'; report: AuditReport }
  | { type: 'AUDIT_REMOVE'; kind: AuditKind }
  | { type: 'IMPORT_RESULT'; mode: Mode; result: ImportResult }
  | { type: 'IMPORT_CONFIRM' | 'IMPORT_REJECT' | 'IMPORT_RECONSIDER'; mode: Mode; domain: string }
  | { type: 'IMPORT_CONFIRM_BATCH'; mode: Mode; candidates: ImportResult['candidates'] }
  | { type: 'IMPORT_FORGET'; mode: Mode }
  | { type: 'IMPORT_CATEGORY'; mode: Mode; companyId: string; category: string }
  | { type: 'RESET_DEMO' }
  | { type: 'CLEAR' };
export function workspaceReducer(state: AppState, event: Event): AppState {
  try {
    if ('mode' in event && !ModeSchema.safeParse(event.mode).success) return state;
    const next = reduceWorkspaceEvent(state, event);
    if (next === state) return state;
    if (
      next.personal !== state.personal &&
      !PersonalWorkspaceSchema.safeParse(next.personal).success
    )
      return state;
    const pending = new Set(next.personal.imports?.pending.map((c) => c.domain) ?? []);
    return {
      ...next,
      importMonthRanges: Object.fromEntries(
        Object.entries(next.importMonthRanges).filter(([domain]) => pending.has(domain)),
      ),
    };
  } catch {
    // A malformed event or rejected calculation cannot discard the previous valid session.
    return state;
  }
}
function reduceWorkspaceEvent(state: AppState, event: Event): AppState {
  if (event.type === 'CLEAR') return initialState();
  if (event.type === 'MODE') return { ...state, mode: event.mode };
  if (event.type === 'RESET_DEMO') return { ...state, demo: initialState().demo };
  if (event.type === 'RESTORE')
    return { ...state, mode: 'personal', personal: event.workspace, importMonthRanges: {} };
  if (event.type === 'ADOPT') return { ...state, personal: event.workspace };
  if (event.type === 'AUDIT_REPORT') {
    const result = AuditReportSchema.safeParse(event.report);
    if (state.mode === 'demo' || !result.success) return state;
    return {
      ...state,
      personal: {
        ...state.personal,
        auditReports: AuditReportsSchema.parse([
          ...(state.personal.auditReports ?? []).filter((r) => r.kind !== result.data.kind),
          result.data,
        ]),
      },
    };
  }
  if (event.type === 'AUDIT_REMOVE') {
    if (state.mode === 'demo' || !AuditKindSchema.safeParse(event.kind).success) return state;
    return {
      ...state,
      personal: {
        ...state.personal,
        auditReports: (state.personal.auditReports ?? []).filter((r) => r.kind !== event.kind),
      },
    };
  }
  if (event.type === 'BREACH_CHECK_RUN') {
    if (
      state.mode === 'demo' ||
      !state.personal.companyIds.length ||
      !z.iso.date().safeParse(event.date).success
    )
      return state;
    const previous = state.personal.checks?.find((c) => c.id === 'BREACH_CATALOG');
    if (previous?.runAt === event.date) return state;
    return {
      ...state,
      personal: {
        ...state.personal,
        checks: recordCheck(state.personal.checks, 'BREACH_CATALOG', event.date),
      },
    };
  }
  if (event.type.startsWith('IMPORT_')) {
    if (!('mode' in event) || event.mode !== 'personal' || state.mode === 'demo') return state;
    const workspace = state.personal;
    const imports = workspace.imports ?? emptyImport();
    let next: Workspace = workspace;
    let monthRanges = state.importMonthRanges;
    if (event.type === 'IMPORT_RESULT') {
      const result = ImportResultSchema.safeParse(event.result);
      if (!result.success) return state;
      monthRanges = result.data.monthRanges ?? {};
      const reviewed = new Set([
        ...imports.rejectedDomains,
        ...Object.values(imports.confirmed).map((c) => c.domain),
      ]);
      next = {
        ...workspace,
        checks: recordCheck(
          workspace.checks,
          result.data.summary.origin?.kind === 'PASSWORD_MANAGER'
            ? 'PASSWORD_MANAGER'
            : result.data.summary.origin
              ? 'GMAIL_READ'
              : 'FILE_IMPORT',
          result.data.summary.importedAt,
        ),
        imports: {
          ...imports,
          summary: result.data.summary,
          pending: result.data.candidates.filter(
            (c) =>
              !reviewed.has(c.domain) ||
              isClassificationRefresh(c, imports.confirmed[candidateCompanyId(c)]),
          ),
        },
      };
    } else if (event.type === 'IMPORT_CONFIRM_BATCH') {
      const parsed = z.array(CandidateSchema).min(1).max(MAX_DOMAINS).safeParse(event.candidates);
      if (!parsed.success) return state;
      const batch = parsed.data;
      const pendingByDomain = new Map(
        imports.pending.map((c) => [c.domain, CandidateSchema.parse(c)]),
      );
      if (
        new Set(batch.map((c) => c.domain)).size !== batch.length ||
        Object.keys(imports.confirmed).length +
          batch.filter((c) => !imports.confirmed[candidateCompanyId(c)]).length >
          MAX_DOMAINS ||
        batch.some((c) => JSON.stringify(pendingByDomain.get(c.domain)) !== JSON.stringify(c))
      )
        return state;
      const companyIds = new Set(workspace.companyIds),
        importedOnlyIds = new Set(imports.importedOnlyIds);
      const discovered = new Map(imports.discovered.map((c) => [c.id, c]));
      const confirmed = { ...imports.confirmed };
      for (const candidate of batch) {
        const id = candidateCompanyId(candidate);
        if (!companyIds.has(id)) importedOnlyIds.add(id);
        companyIds.add(id);
        confirmed[id] = candidate;
        pendingByDomain.delete(candidate.domain);
        if (!catalog.companies.some((c) => c.id === id))
          discovered.set(
            id,
            DiscoveredCompanySchema.parse({
              id,
              name: candidate.domain,
              domain: candidate.domain,
              parent: 'Not reviewed',
              category: 'Unknown',
              isDemo: false,
              reviewed: false,
            }),
          );
      }
      next = {
        ...workspace,
        companyIds: [...companyIds],
        imports: {
          ...imports,
          confirmed,
          importedOnlyIds: [...importedOnlyIds],
          discovered: [...discovered.values()],
          pending: [...pendingByDomain.values()],
        },
      };
    } else if (event.type === 'IMPORT_RECONSIDER') {
      if (!imports.rejectedDomains.includes(event.domain)) return state;
      next = {
        ...workspace,
        imports: {
          ...imports,
          rejectedDomains: imports.rejectedDomains.filter((domain) => domain !== event.domain),
          ...(imports.newSourceRejectedDomains
            ? {
                newSourceRejectedDomains: imports.newSourceRejectedDomains.filter(
                  (domain) => domain !== event.domain,
                ),
              }
            : {}),
        },
      };
    } else if (event.type === 'IMPORT_FORGET') {
      monthRanges = {};
      next = { ...workspace, imports: { ...imports, pending: [], summary: null } };
    } else if (event.type === 'IMPORT_CATEGORY') {
      const company = imports.discovered.find((c) => c.id === event.companyId);
      if (!company) return state;
      const parsed = DiscoveredCompanySchema.safeParse({ ...company, category: event.category });
      if (!parsed.success) return state;
      next = {
        ...workspace,
        imports: {
          ...imports,
          discovered: imports.discovered.map((c) => (c.id === company.id ? parsed.data : c)),
        },
      };
    } else if (event.type === 'IMPORT_CONFIRM' || event.type === 'IMPORT_REJECT') {
      const candidate = imports.pending.find((c) => c.domain === event.domain);
      if (!candidate) return state;
      const pending = imports.pending.filter((c) => c.domain !== event.domain);
      if (event.type === 'IMPORT_REJECT') {
        if (isClassificationRefresh(candidate, imports.confirmed[candidateCompanyId(candidate)]))
          return { ...state, personal: { ...workspace, imports: { ...imports, pending } } };
        next = {
          ...workspace,
          imports: {
            ...imports,
            pending,
            rejectedDomains: [...imports.rejectedDomains, candidate.domain],
            ...(candidate.origin?.kind === 'PASSWORD_MANAGER'
              ? {
                  newSourceRejectedDomains: [
                    ...(imports.newSourceRejectedDomains ?? []),
                    candidate.domain,
                  ],
                }
              : {}),
          },
        };
      } else {
        const id = candidateCompanyId(candidate);
        if (!imports.confirmed[id] && Object.keys(imports.confirmed).length >= MAX_DOMAINS)
          return state;
        const exists = workspace.companyIds.includes(id);
        const known = catalog.companies.some((c) => c.id === id);
        next = {
          ...workspace,
          companyIds: exists ? workspace.companyIds : [...workspace.companyIds, id],
          imports: {
            ...imports,
            pending,
            confirmed: { ...imports.confirmed, [id]: candidate },
            importedOnlyIds: exists ? imports.importedOnlyIds : [...imports.importedOnlyIds, id],
            discovered: known
              ? imports.discovered
              : [
                  ...imports.discovered,
                  {
                    id,
                    name: candidate.domain,
                    domain: candidate.domain,
                    parent: 'Not reviewed',
                    category: 'Unknown',
                    isDemo: false,
                    reviewed: false,
                  },
                ],
          },
        };
      }
    }
    const validated = PersonalWorkspaceSchema.safeParse(next);
    return validated.success
      ? {
          ...state,
          personal: validated.data,
          importMonthRanges: monthRanges,
          importQueueVersion:
            state.importQueueVersion +
            (event.type === 'IMPORT_RESULT' || event.type === 'IMPORT_FORGET' ? 1 : 0),
        }
      : state;
  }
  // Also reject stale personal controls after the active workspace changes to demo.
  if (
    (event.type === 'ADD' || event.type === 'REMOVE') &&
    (event.mode !== 'personal' || state.mode === 'demo')
  )
    return state;
  if (event.type === 'ADD') {
    if (
      !allCompanies(state.personal, catalog).some((c) => c.id === event.companyId) ||
      state.personal.companyIds.includes(event.companyId)
    )
      return state;
    return {
      ...state,
      personal: { ...state.personal, companyIds: [...state.personal.companyIds, event.companyId] },
    };
  }
  if (event.type === 'REMOVE') {
    const imports = state.personal.imports;
    const candidate = imports?.confirmed[event.companyId];
    // Keep removal and its rejection atomic without exceeding the existing schema cap.
    if (candidate && imports!.rejectedDomains.length >= MAX_DOMAINS) return state;
    const progress = { ...state.personal.progress };
    for (const action of workspaceActions(allCompanies(state.personal, catalog), catalog).filter(
      (a) => a.companyId === event.companyId,
    ))
      delete progress[action.id];
    return {
      ...state,
      personal: {
        ...state.personal,
        companyIds: state.personal.companyIds.filter((id) => id !== event.companyId),
        progress,
        ...(state.personal.imports
          ? {
              imports: {
                ...state.personal.imports,
                ...(candidate
                  ? {
                      rejectedDomains: [
                        ...state.personal.imports.rejectedDomains,
                        candidate.domain,
                      ],
                      ...(candidate.origin?.kind === 'PASSWORD_MANAGER'
                        ? {
                            newSourceRejectedDomains: [
                              ...(state.personal.imports.newSourceRejectedDomains ?? []),
                              candidate.domain,
                            ],
                          }
                        : {}),
                    }
                  : {}),
                discovered: state.personal.imports.discovered.filter(
                  (c) => c.id !== event.companyId,
                ),
                confirmed: Object.fromEntries(
                  Object.entries(state.personal.imports.confirmed).filter(
                    ([id]) => id !== event.companyId,
                  ),
                ),
                importedOnlyIds: state.personal.imports.importedOnlyIds.filter(
                  (id) => id !== event.companyId,
                ),
              },
            }
          : {}),
      },
    };
  }
  if (event.type !== 'ACTION') return state;
  if (!ActionStatusSchema.safeParse(event.status).success) return state;
  const workspace = state[event.mode];
  const data = event.mode === 'demo' ? demo : catalog;
  if (state.mode !== null && state.mode !== event.mode) return state;
  const action = workspaceActions(allCompanies(workspace, data), data).find(
    (a) => a.id === event.actionId,
  );
  if (!action || !workspace.companyIds.includes(action.companyId)) return state;
  if ('requestKind' in action && event.status === 'OPENED') return state;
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
  const companies = allCompanies(workspace, data).filter((c) =>
    workspace.companyIds.includes(c.id),
  );
  const actions = workspaceActions(companies, data);
  return {
    companies: companies.length,
    actions: actions.length,
    done: actions.filter((a) => workspace.progress[a.id] === 'DONE').length,
    reviewedPolicies: companies.filter((c) =>
      data.facts.some((f) => f.companyId === c.id && f.value !== 'Unknown'),
    ).length,
  };
}
