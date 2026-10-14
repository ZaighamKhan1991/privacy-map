import { z } from 'zod';
import { catalog } from '../data/catalog';
import { discoveredId } from '../data/senders';
import { requestCompany } from '../domain/requests';
import { CheckRunsSchema } from '../domain/checks';
import { AuditReportsSchema } from '../domain/self-audit';
import { isClassificationRefresh } from './inference';
import {
  ActionStatusSchema,
  Dataset,
  Evidence,
  EvidenceSchema,
  Workspace,
  WorkspaceCompany,
} from '../domain/models';
import {
  emptyImport,
  ImportCandidate,
  ImportWorkspaceSchema,
  MAX_DOMAINS,
  signalLabels,
  signalStrength,
} from './models';

export function candidateCompanyId(candidate: ImportCandidate) {
  // Exact service-domain matches only; a parent-company domain does not inherit product policies.
  return (
    catalog.companies.find((company) => company.domain === candidate.domain)?.id ??
    discoveredId(candidate.domain)
  );
}
export function allCompanies(workspace: Workspace, data: Dataset): WorkspaceCompany[] {
  return [...data.companies, ...(workspace.imports?.discovered ?? [])];
}
export function importedEvidence(companyId: string, candidate: ImportCandidate): Evidence {
  const gmail = candidate.origin?.kind === 'GMAIL' ? candidate.origin : undefined;
  if (candidate.origin?.kind === 'PASSWORD_MANAGER')
    return EvidenceSchema.parse({
      id: `imported-${companyId}`,
      claim: `A saved login for ${candidate.domain} appears in the password CSV you provided.`,
      sourceKind: 'OBSERVED',
      scope: 'USER_SPECIFIC',
      isDemo: false,
      sourceTitle: 'Your explicitly selected password CSV',
      observationMethod: 'PASSWORD_CSV',
      url: null,
      excerpt: null,
      retrievedAt: candidate.importedAt,
      reviewedAt: null,
      publishedAt: null,
      product: candidate.domain,
      region: 'Not assessed',
      conditions: `${candidate.messageCount} saved login row(s) with this site domain. Only the URL column is selected for parsing.`,
      confidence: 'CONDITIONAL',
      rationale:
        'The file contains a saved login; account ownership and current validity are not verified.',
      limitations:
        'Saved logins can be stale, shared, or belong to someone else. This does not prove a current account or a company data holding. Usernames, passwords, full URLs, paths, and file names are not retained.',
    });
  return EvidenceSchema.parse({
    id: `imported-${companyId}`,
    claim:
      candidate.signal === 'BULK'
        ? `A message from ${candidate.domain} ${gmail ? 'was returned by Gmail during the read you authorized' : 'appears in the mail export you provided'}. No supported event pattern was matched.`
        : `A message from ${candidate.domain} with a ${signalLabels[candidate.signal].toLowerCase()} subject pattern ${gmail ? 'was returned by Gmail during the read you authorized' : 'appears in the mail export you provided'}.`,
    sourceKind: 'OBSERVED',
    scope: 'USER_SPECIFIC',
    isDemo: false,
    sourceTitle: gmail ? 'Gmail headers you authorized' : 'Your locally selected mail export',
    observationMethod: gmail ? 'GMAIL_API' : 'MAIL_EXPORT',
    url: null,
    excerpt: null,
    retrievedAt: candidate.importedAt,
    reviewedAt: null,
    publishedAt: null,
    product: candidate.domain,
    region: 'Not assessed',
    conditions: `${candidate.messageCount} message(s) found in this import. Strongest matching signal: ${signalLabels[candidate.signal]}.${gmail ? ` Gmail read: up to ${gmail.limit} messages from ${gmail.mailbox === 'INBOX' ? 'Inbox' : 'All mail excluding spam and trash'}. This is a bounded read, not a complete account inventory.` : ''}`,
    confidence:
      candidate.signal === 'BULK'
        ? 'UNASSESSED'
        : candidate.signal === 'SIGNUP'
          ? 'CONDITIONAL'
          : 'DIRECT',
    rationale: `${signalStrength(candidate.signal)} matching signal describes the header pattern, not sender authenticity or ownership.`,
    limitations: gmail
      ? 'A Gmail message is a trace of contact, not proof of an account with the sender, current data holding, or a transfer. Sender headers can be spoofed and messages forwarded. Only a bounded selection was read. Subjects, addresses, message IDs, and bodies are not retained.'
      : 'A message is a trace of contact in the supplied file, not proof of an account, current data holding, or a transfer. Senders can be spoofed and exports can contain forwarded or altered mail. Subjects and message bodies are not retained.',
  });
}
export function observationLabel(evidence: Evidence) {
  if (evidence.observationMethod === 'PASSWORD_CSV') return 'Found in your saved-login file';
  return evidence.observationMethod === 'GMAIL_API'
    ? 'Found through your Gmail connection'
    : 'Found in your own export';
}
export const PersonalWorkspaceSchema = z
  .object({
    companyIds: z.array(z.string()).max(MAX_DOMAINS + catalog.companies.length),
    progress: z.record(z.string(), ActionStatusSchema),
    imports: ImportWorkspaceSchema.optional(),
    checks: CheckRunsSchema.optional(),
    auditReports: AuditReportsSchema.optional(),
  })
  .strict()
  .superRefine((workspace, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
    const imports = workspace.imports ?? emptyImport();
    const known = new Set([
      ...catalog.companies.map((c) => c.id),
      ...imports.discovered.map((c) => c.id),
    ]);
    if (
      new Set(workspace.companyIds).size !== workspace.companyIds.length ||
      workspace.companyIds.some((id) => !known.has(id))
    )
      fail('Unknown or duplicate company ID.');
    for (const id of Object.keys(workspace.progress))
      if (
        !catalog.actions.some((a) => a.id === id && workspace.companyIds.includes(a.companyId)) &&
        !(requestCompany(id, workspace.companyIds) && workspace.progress[id] !== 'OPENED')
      )
        fail('Unknown or unselected action.');
    if (new Set(imports.discovered.map((c) => c.id)).size !== imports.discovered.length)
      fail('Duplicate discovered company.');
    if (
      new Set(imports.importedOnlyIds).size !== imports.importedOnlyIds.length ||
      imports.importedOnlyIds.some(
        (id) => !imports.confirmed[id] || !workspace.companyIds.includes(id),
      )
    )
      fail('Imported selections need confirmed evidence.');
    if (Object.keys(imports.confirmed).length > MAX_DOMAINS) fail('Import limit exceeded.');
    const confirmedDomains = new Set<string>();
    for (const [id, candidate] of Object.entries(imports.confirmed)) {
      if (
        candidateCompanyId(candidate) !== id ||
        !workspace.companyIds.includes(id) ||
        confirmedDomains.has(candidate.domain)
      )
        fail('Confirmed import has mismatched company.');
      confirmedDomains.add(candidate.domain);
    }
    for (const company of imports.discovered)
      if (
        imports.confirmed[company.id]?.domain !== company.domain ||
        !imports.importedOnlyIds.includes(company.id)
      )
        fail('Discovered company needs an explicit import confirmation.');
    if (
      new Set(imports.rejectedDomains).size !== imports.rejectedDomains.length ||
      imports.rejectedDomains.some((domain) => confirmedDomains.has(domain))
    )
      fail('Invalid rejection decisions.');
    const pending = imports.pending.map((c) => c.domain);
    if (
      new Set(imports.newSourceRejectedDomains ?? []).size !==
        (imports.newSourceRejectedDomains?.length ?? 0) ||
      imports.newSourceRejectedDomains?.some((domain) => !imports.rejectedDomains.includes(domain))
    )
      fail('Invalid new-source rejection provenance.');
    if (
      new Set(pending).size !== pending.length ||
      imports.pending.some(
        (candidate) =>
          imports.rejectedDomains.includes(candidate.domain) ||
          (confirmedDomains.has(candidate.domain) &&
            !isClassificationRefresh(candidate, imports.confirmed[candidateCompanyId(candidate)])),
      )
    )
      fail('Reviewed domains cannot remain pending.');
  });
// Preserve private import state when adopting ordinary saved catalog changes from another tab.
export function adoptSaved(
  local: Workspace,
  saved: Workspace,
  includesImports: boolean,
  includesNewSources = false,
  includesAudits = false,
): Workspace {
  const auditReports = includesAudits ? saved.auditReports : local.auditReports;
  saved = { ...saved, auditReports };
  const checks = [...(local.checks ?? []), ...(saved.checks ?? [])].reduce(
    (all, run) => {
      const previous = all.find((c) => c.id === run.id);
      if (!previous) all.push(run);
      else if (run.runAt > previous.runAt) all[all.indexOf(previous)] = run;
      return all;
    },
    [] as NonNullable<Workspace['checks']>,
  );
  const localImports = local.imports;
  if (!localImports) return { ...saved, ...(checks.length ? { checks } : {}) };
  const imports = saved.imports ?? emptyImport();
  const privateEntries = Object.entries(localImports.confirmed).filter(
    ([, c]) => !includesImports || (!includesNewSources && c.origin?.kind === 'PASSWORD_MANAGER'),
  );
  const privateIds = new Set(privateEntries.map(([id]) => id));
  const privateOnly = localImports.importedOnlyIds.filter((id) => privateIds.has(id));
  const companyIds = [...new Set([...saved.companyIds, ...privateOnly])];
  const confirmed = {
    ...imports.confirmed,
    ...Object.fromEntries(privateEntries.filter(([id]) => companyIds.includes(id))),
  };
  const confirmedDomains = new Set(Object.values(confirmed).map((c) => c.domain));
  const rejectedDomains = [
    ...new Set([
      ...imports.rejectedDomains,
      ...localImports.rejectedDomains.filter(
        (d) =>
          !includesImports ||
          (!includesNewSources && localImports.newSourceRejectedDomains?.includes(d)),
      ),
    ]),
  ].filter((d) => !confirmedDomains.has(d));
  const reviewed = new Set([...confirmedDomains, ...rejectedDomains]);
  const manualSaved = saved.companyIds.filter((id) => !imports.importedOnlyIds.includes(id));
  const privateProgress = Object.fromEntries(
    Object.entries(local.progress).filter(([id]) => {
      const owner =
        catalog.actions.find((a) => a.id === id)?.companyId ?? requestCompany(id, local.companyIds);
      return owner && privateOnly.includes(owner) && !saved.companyIds.includes(owner);
    }),
  );
  return {
    ...saved,
    companyIds,
    progress: { ...privateProgress, ...saved.progress },
    ...(checks.length ? { checks } : {}),
    imports: {
      ...imports,
      confirmed,
      discovered: [
        ...new Map(
          [
            ...imports.discovered,
            ...localImports.discovered.filter((c) => privateIds.has(c.id)),
          ].map((c) => [c.id, c]),
        ).values(),
      ],
      importedOnlyIds: [...new Set([...imports.importedOnlyIds, ...privateOnly])].filter(
        (id) => !manualSaved.includes(id),
      ),
      rejectedDomains,
      ...([
        ...(imports.newSourceRejectedDomains ?? []),
        ...(localImports.newSourceRejectedDomains ?? []),
      ].length
        ? {
            newSourceRejectedDomains: [
              ...new Set([
                ...(imports.newSourceRejectedDomains ?? []),
                ...(localImports.newSourceRejectedDomains ?? []),
              ]),
            ].filter((d) => rejectedDomains.includes(d)),
          }
        : {}),
      pending: localImports.pending.filter(
        (c) =>
          !reviewed.has(c.domain) || isClassificationRefresh(c, confirmed[candidateCompanyId(c)]),
      ),
      summary: localImports.summary,
    },
  };
}
